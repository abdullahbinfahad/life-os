import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useStore } from './store';
import { cloudEnabled, supabase } from './supabase';
import { mergeSnapshots } from './syncMerge';
import { clearBase, clearDirty, isDirty, loadBase, markDirty, saveBase } from './syncBase';

export type SyncStatus = 'off' | 'loading' | 'saving' | 'saved' | 'error' | 'offline';

interface AuthState {
  ready: boolean;
  cloudHydrated: boolean;
  session: Session | null;
  user: User | null;
  guest: boolean; // chose "use without account" (this device only)
  sync: SyncStatus;
  syncError?: string;
  lastSynced?: string;
  recovery: boolean; // arrived from a password-reset link
  setGuest: (g: boolean) => void;
  setRecovery: (r: boolean) => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      ready: !cloudEnabled,
      cloudHydrated: false,
      session: null,
      user: null,
      guest: false,
      sync: 'off',
      recovery: false,
      setGuest: (guest) => set({ guest }),
      setRecovery: (recovery) => set({ recovery }),
    }),
    { name: 'life-circle-auth', partialize: (s) => ({ guest: s.guest }) },
  ),
);

/* ------------------------------------------------------------------ */
/* Cloud sync: one JSON document per user, protected by RLS.           */
/* ------------------------------------------------------------------ */

const snapshot = () => {
  const { categories, items, goals, projects, habits, journal, albums, settings, trash, focusSessions, rewardEvents, study, contacts, schedules, planner } = useStore.getState();
  return { version: 8, categories, items, goals, projects, habits, journal, albums, settings, trash, focusSessions, rewardEvents, study, contacts, schedules, planner };
};

let unsubscribe: (() => void) | null = null;
let realtimeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;
let currentUserId: string | null = null;
let cloudHydratedUserId: string | null = null;
let syncStartingUserId: string | null = null;
let syncGeneration = 0;
let changeRevision = 0;
let syncedRevision = 0;
let pushPromise: Promise<boolean> | null = null;
let refreshInterval = 0;

function syncErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String((error as any)?.message ?? error ?? 'Unknown error');
  if (/Could not find the table|does not exist|schema cache/i.test(message))
    return 'Cloud storage is not installed yet. The project owner must run supabase/schema.sql in the Supabase SQL Editor.';
  if (/row-level security|permission denied|not allowed/i.test(message))
    return 'Cloud storage rejected this request. Check that the Life OS tables and owner-only RLS policies are installed.';
  return message;
}

type RemoteRow = { data: Record<string, unknown>; updated_at: string };
const hasStudy = (data: Record<string, unknown>) => !!data.study && typeof data.study === 'object' && !Array.isArray(data.study);
// An older app version may send no study data: keep this device's instead of wiping it.
const withLocalStudy = (data: Record<string, unknown>) => (hasStudy(data) ? data : { ...data, study: useStore.getState().study });
const hasLocalContent = () => { const s = useStore.getState(); return s.items.length + s.goals.length + s.projects.length + s.habits.length + s.journal.length + s.contacts.length > 0; };

async function fetchRemote(userId: string, signal?: AbortSignal): Promise<RemoteRow | null> {
  let query = supabase!.from('life_data').select('data, updated_at').eq('user_id', userId);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data && data.data && Object.keys(data.data).length ? (data as RemoteRow) : null;
}

function applySnapshot(data: Record<string, unknown>) {
  applyingRemote = true;
  try { useStore.getState().importAll(data as Parameters<ReturnType<typeof useStore.getState>['importAll']>[0]); } finally { applyingRemote = false; }
}

/** Merge a newer cloud version into this device's unsaved work (nothing is overwritten). */
async function mergeRemoteIn(userId: string, remote: RemoteRow) {
  const base = await loadBase(userId);
  const merged = mergeSnapshots(base?.data ?? null, snapshot() as Record<string, unknown>, withLocalStudy(remote.data));
  applySnapshot(merged);
  // The cloud version is now the agreed base; the merged result still has to be saved.
  await saveBase(userId, { updatedAt: remote.updated_at, data: remote.data });
}

/**
 * Save this device's snapshot. A save only replaces the exact cloud version this
 * device last saw; if another device saved in between, its changes are merged in
 * first and the save is retried, so one device can never wipe out another's work.
 */
async function pushNow() {
  if (!supabase || !currentUserId || cloudHydratedUserId !== currentUserId) return false;
  if (!navigator.onLine) { useAuth.setState({ sync: 'offline' }); return false; }
  if (pushPromise) return pushPromise;
  const owner = currentUserId;
  pushPromise = (async () => {
    useAuth.setState({ sync: 'saving', syncError: undefined });
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const revision = changeRevision;
        const payload = snapshot();
        const base = await loadBase(owner);
        const stampNow = new Date().toISOString();
        let saved: string | null = null;
        if (base) {
          const { data, error } = await supabase!.from('life_data')
            .update({ data: payload, updated_at: stampNow })
            .eq('user_id', owner).eq('updated_at', base.updatedAt)
            .select('updated_at');
          if (error) throw error;
          saved = data?.[0]?.updated_at ?? null;
        } else {
          const { data, error } = await supabase!.from('life_data')
            .insert({ user_id: owner, data: payload, updated_at: stampNow })
            .select('updated_at');
          if (error && error.code !== '23505') throw error; // 23505: a row already exists → merge below
          saved = error ? null : data?.[0]?.updated_at ?? null;
        }
        if (currentUserId !== owner) return false;
        if (saved) {
          await saveBase(owner, { updatedAt: saved, data: payload as Record<string, unknown> });
          syncedRevision = revision;
          if (changeRevision === syncedRevision) {
            clearDirty(owner);
            useAuth.setState({ sync: 'saved', lastSynced: saved, syncError: undefined });
            return true;
          }
          continue; // more edits arrived while saving
        }
        // Another device saved first: bring its changes in, then save the merge.
        const remote = await fetchRemote(owner);
        if (currentUserId !== owner) return false;
        if (remote) await mergeRemoteIn(owner, remote);
        else await clearBase(owner).then(() => markDirty(owner)); // the row vanished: insert again
      }
      throw new Error('Your data changed on another device while saving. It will retry automatically.');
    } catch (error) {
      const message = syncErrorMessage(error);
      if (currentUserId === owner) useAuth.setState({ sync: 'error', syncError: message });
      console.error('Sync failed:', message);
      return false;
    } finally {
      pushPromise = null;
    }
  })();
  return pushPromise;
}

function schedulePush() {
  if (applyingRemote) return;
  changeRevision += 1;
  if (currentUserId) markDirty(currentUserId);
  if (timer) clearTimeout(timer);
  timer = setTimeout(pushNow, 1200);
}

export async function syncNow() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!currentUserId) return false;
  if (cloudHydratedUserId !== currentUserId) return startSync(currentUserId);
  if (changeRevision === syncedRevision && !isDirty(currentUserId)) { await refreshFromCloud(); return useAuth.getState().sync !== 'error'; }
  return pushNow();
}

let refreshing: Promise<void> | null = null;
/** Pick up changes made on other devices (on resume, reconnect, live update, and every minute). */
async function refreshFromCloud() {
  if (!supabase || !currentUserId || cloudHydratedUserId !== currentUserId || !navigator.onLine) return;
  if (refreshing) return refreshing;
  const owner = currentUserId;
  const generation = syncGeneration;
  refreshing = (async () => {
    try {
      const { data, error } = await supabase!.from('life_data').select('updated_at').eq('user_id', owner).maybeSingle();
      if (error || generation !== syncGeneration || currentUserId !== owner) return;
      const base = await loadBase(owner);
      const dirty = changeRevision !== syncedRevision || isDirty(owner);
      if (data?.updated_at && base?.updatedAt === data.updated_at) { if (dirty) await pushNow(); return; }
      if (dirty || pushPromise) { await pushNow(); return; } // a save merges the newer version in
      const remote = await fetchRemote(owner);
      if (!remote || generation !== syncGeneration || currentUserId !== owner || changeRevision !== syncedRevision) return;
      applySnapshot(withLocalStudy(remote.data));
      await saveBase(owner, { updatedAt: remote.updated_at, data: remote.data });
      useAuth.setState({ sync: 'saved', lastSynced: remote.updated_at, syncError: undefined });
      if (!hasStudy(remote.data)) { changeRevision += 1; markDirty(owner); void pushNow(); }
    } catch (error) {
      console.warn('Live sync refresh failed:', syncErrorMessage(error));
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function startSync(userId: string): Promise<boolean> {
  if (!supabase) return false;
  if (currentUserId === userId && (unsubscribe || syncStartingUserId === userId)) return cloudHydratedUserId === userId;
  stopSync();
  currentUserId = userId;
  const generation = syncGeneration;
  syncStartingUserId = userId;
  changeRevision = 0;
  syncedRevision = 0;
  useAuth.setState({ sync: 'loading', syncError: undefined, cloudHydrated: false });

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    let remote: RemoteRow | null;
    try { remote = await fetchRemote(userId, controller.signal); } finally { window.clearTimeout(timeout); }
    if (generation !== syncGeneration || currentUserId !== userId) return false;

    // A successful read (including no row for a new account) is the only point
    // at which writes are allowed. This prevents a transient read failure from
    // replacing valid cloud data with an empty device snapshot.
    cloudHydratedUserId = userId;
    useAuth.setState({ cloudHydrated: true });
    let localOwner: string | null = null;
    try { localOwner = localStorage.getItem('life-circle-owner'); } catch { /* Storage may be unavailable in private browsing. */ }
    if (localOwner && localOwner !== userId) { useStore.getState().resetAll(); await clearBase(userId); }
    const unsaved = localOwner === userId && isDirty(userId);   // edits made here that never reached the cloud
    const guestWork = !localOwner && hasLocalContent();          // used without an account, now signing in

    if (remote) {
      if (unsaved || guestWork) {
        // Keep this device's unsaved work AND everything in the cloud.
        await mergeRemoteIn(userId, remote);
        if (guestWork) await saveBase(userId, { updatedAt: remote.updated_at, data: remote.data });
        changeRevision = 1; markDirty(userId);
        await pushNow();
      } else {
        applySnapshot(withLocalStudy(remote.data));
        await saveBase(userId, { updatedAt: remote.updated_at, data: remote.data });
        useAuth.setState({ sync: 'saved', lastSynced: remote.updated_at, syncError: undefined });
        if (!hasStudy(remote.data)) { changeRevision = 1; markDirty(userId); await pushNow(); }
      }
    } else {
      // First sign-in for this account: keep this device's work.
      await clearBase(userId);
      changeRevision = 1; markDirty(userId);
      await pushNow();
    }
    if (generation !== syncGeneration || currentUserId !== userId) return false;
    try { localStorage.setItem('life-circle-owner', userId); } catch { /* Cloud ownership remains authoritative. */ }
    unsubscribe = useStore.subscribe(schedulePush);
    realtimeChannel = supabase.channel(`life-data-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'life_data', filter: `user_id=eq.${userId}` }, () => { void refreshFromCloud(); })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.warn('Live sync is temporarily unavailable; changes still merge when this device syncs.');
      });
    refreshInterval = window.setInterval(() => { if (document.visibilityState === 'visible') void refreshFromCloud(); }, 60000);
    return true;
  } catch (error) {
    if (generation !== syncGeneration || currentUserId !== userId) return false;
    cloudHydratedUserId = null;
    const message = syncErrorMessage(error);
    useAuth.setState({ sync: 'error', syncError: message, cloudHydrated: false });
    console.error('Cloud load failed:', message);
    return false;
  } finally {
    if (generation === syncGeneration && syncStartingUserId === userId) syncStartingUserId = null;
  }
}

function stopSync() {
  syncGeneration += 1;
  syncStartingUserId = null;
  cloudHydratedUserId = null;
  unsubscribe?.();
  unsubscribe = null;
  if (realtimeChannel && supabase) void supabase.removeChannel(realtimeChannel);
  realtimeChannel = null;
  if (timer) clearTimeout(timer);
  timer = null;
  window.clearInterval(refreshInterval);
  refreshInterval = 0;
  currentUserId = null;
  useAuth.setState({ cloudHydrated: false });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

export function initAuth() {
  if (!supabase) return;
  const bootTimeout = window.setTimeout(() => {
    if (!useAuth.getState().ready) useAuth.setState({ ready: true, sync: 'error', syncError: 'Sign-in check is taking longer than expected. You can sign in or continue on this device.' });
  }, 2500);
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) useAuth.setState({ sync: 'error', syncError: syncErrorMessage(error) });
    useAuth.setState({ session: data.session, user: data.session?.user ?? null, ready: true });
    if (data.session) startSync(data.session.user.id);
  }).catch((error) => {
    useAuth.setState({ ready: true, sync: 'error', syncError: syncErrorMessage(error) });
  }).finally(() => window.clearTimeout(bootTimeout));
  supabase.auth.onAuthStateChange((event, session) => {
    useAuth.setState({ session, user: session?.user ?? null, ready: true });
    if (event === 'PASSWORD_RECOVERY') useAuth.setState({ recovery: true });
    if (session) { useAuth.setState({ guest: false }); startSync(session.user.id); }
    if (event === 'SIGNED_OUT') stopSync();
  });
  window.addEventListener('online', () => {
    if (!currentUserId) return;
    if (cloudHydratedUserId === currentUserId) void refreshFromCloud();
    else void startSync(currentUserId);
  });
  // Coming back to the app (phone unlocked, tab switched back): pick up other devices' changes.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && currentUserId && cloudHydratedUserId === currentUserId) void refreshFromCloud(); });
  window.addEventListener('beforeunload', () => { if (timer) pushNow(); });
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

const desktopBridge = () => window.lifeOSDesktop;
const webRedirectTo = () => window.location.origin + window.location.pathname;
function createDesktopOAuthState() {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const auth = {
  async google() {
    const desktop = desktopBridge();
    // Native Android app: use a lifeos:// deep link so Google returns to the app
    // (a web redirect would strand sign-in in the system browser).
    if (import.meta.env.VITE_NATIVE && !desktop) {
      const native = await supabase!.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: 'lifeos://auth/callback', skipBrowserRedirect: true },
      });
      if (native.error || !native.data.url) return native;
      try {
        const { Browser } = await import('@capacitor/browser');
        await Browser.open({ url: native.data.url });
      } catch (error) {
        return { ...native, error: error instanceof Error ? error : new Error('Could not open Google sign-in.') };
      }
      return native;
    }
    let oauthRedirect = webRedirectTo();
    if (desktop) {
      try {
        oauthRedirect = `lifeos://auth/callback?app_state=${createDesktopOAuthState()}`;
      } catch {
        return {
          data: { provider: 'google' as const, url: null },
          error: new Error('Secure desktop sign-in could not be prepared.'),
        };
      }
    }
    const result = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: oauthRedirect, skipBrowserRedirect: Boolean(desktop) },
    });
    if (result.error || !desktop || !result.data.url) return result;
    try {
      await desktop.openOAuth(result.data.url);
      return result;
    } catch (error) {
      return {
        ...result,
        error: error instanceof Error ? error : new Error('Could not open Google sign-in in your browser.'),
      };
    }
  },
  signUpEmail: (email: string, password: string, name: string) =>
    supabase!.auth.signUp({ email, password, options: { emailRedirectTo: webRedirectTo(), data: { full_name: name } } }),
  signInEmail: (email: string, password: string) => supabase!.auth.signInWithPassword({ email, password }),
  signUpPhone: (phone: string, password: string, name: string) =>
    supabase!.auth.signUp({ phone, password, options: { data: { full_name: name } } }),
  verifyPhone: (phone: string, token: string) => supabase!.auth.verifyOtp({ phone, token, type: 'sms' }),
  signInPhone: (phone: string, password: string) => supabase!.auth.signInWithPassword({ phone, password }),
  resetPassword: (email: string) => supabase!.auth.resetPasswordForEmail(email, { redirectTo: webRedirectTo() }),
  updatePassword: (password: string) => supabase!.auth.updateUser({ password }),
  async signOut() {
    const saved = await syncNow();
    if (!saved) throw new Error(useAuth.getState().syncError || 'Could not save your latest changes. Please retry sync before signing out.');
    const userId = currentUserId;
    // Sign out on this device only; other devices stay signed in.
    const { error } = await supabase!.auth.signOut({ scope: 'local' });
    if (error) throw error;
    if (userId) await clearBase(userId);
    // Remove this account's data from the device so the next person can't see it.
    useStore.getState().resetAll();
    localStorage.removeItem('life-circle-owner');
  },
  async deleteAccount() {
    const { error } = await supabase!.rpc('delete_my_account');
    if (error) throw error;
    stopSync();
    await supabase!.auth.signOut();
    useStore.getState().resetAll();
    localStorage.removeItem('life-circle-owner');
  },
};

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const normalizePhone = (v: string) => {
  const d = v.replace(/[^\d+]/g, '');
  return d.startsWith('+') ? d : d.startsWith('00') ? '+' + d.slice(2) : d ? '+' + d : '';
};
export const isPhone = (v: string) => /^\+[1-9]\d{7,14}$/.test(normalizePhone(v));

export function passwordIssues(pw: string) {
  const issues: string[] = [];
  if (pw.length < 8) issues.push('at least 8 characters');
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) issues.push('upper and lower case letters');
  if (!/\d/.test(pw)) issues.push('a number');
  return issues;
}
export const passwordScore = (pw: string) =>
  Math.min(4, [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw), pw.length >= 12].filter(Boolean).length);

export function friendlyAuthError(msg?: string) {
  if (!msg) return 'Something went wrong. Please try again.';
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Wrong email/phone or password.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first — check your inbox.';
  if (m.includes('already registered') || m.includes('already exists')) return 'An account with this email/phone already exists. Try signing in.';
  if (m.includes('unsupported provider') || (m.includes('google') && m.includes('provider'))) return 'Google sign-in is not enabled in the project yet. Use email sign-in for now, or ask the project owner to enable Google under Supabase → Authentication → Sign In / Providers.';
  if (m.includes('phone') && m.includes('provider')) return 'Phone sign-up is not enabled yet on this server. Use email sign-up, or enable Phone under Supabase → Authentication → Sign In / Providers.';
  if (m.includes('rate limit')) return 'Too many attempts. Please wait a minute and try again.';
  if (m.includes('token') && m.includes('expired')) return 'That code has expired. Request a new one.';
  return msg;
}
