import { translate as tr } from '../lib/locales';
import { AlertTriangle, Bell, Camera, Check, Cloud, CloudSun, Database, Download, Eye, FileSpreadsheet, FileUp, ImagePlus, Keyboard, Lock, Palette, Plus, ShieldCheck, SlidersHorizontal, Sparkles, Tags, Trash2, Upload, UserRound, Wand2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDragSensors } from '../lib/dnd';
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PageHeader } from '../components/ui';
import { useStore } from '../lib/store';
import { syncNow, useAuth } from '../lib/auth';
import { useOwnerAdmin } from '../lib/admin';
import { compressImage, deletePrivateImage, formatBytes, getPrivateImageUrl, uploadPrivateImage } from '../lib/media';
import type { Settings as SettingsData } from '../lib/types';
import { cloudEnabled, supabase } from '../lib/supabase';
import { csvEscape, download, localeForLanguage, parseCSV, today } from '../lib/utils';
import { APP_LANGUAGES } from '../lib/locales';
import { playFeedback } from '../lib/sounds';
import { EARNED_THEMES, isThemeUnlocked } from '../lib/themes';
import { createClient } from '@supabase/supabase-js';
import NotificationSettings from '../components/NotificationSettings';
import { PlacePicker } from '../components/WeatherCard';
import { notifyPrefs, requestPermission, showAppNotification } from '../lib/notify';
import { cx } from '../lib/utils';
import '../components/projects/team/TeamWorkspace.css';
import './Settings.css';

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: UserRound }, { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal }, { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'weather', label: 'Weather', icon: CloudSun }, { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'data', label: 'Data & backup', icon: Database }, { id: 'privacy', label: 'Privacy', icon: ShieldCheck }, { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
] as const;

function Section({ id, title, hint, icon: Icon, children }: { id: string; title: string; hint?: string; icon: typeof Bell; children: React.ReactNode }) {
  return <section id={`st-${id}`} className="st-section" aria-labelledby={`st-${id}-title`}>
    <header className="st-section-head"><span className="st-section-icon"><Icon size={17} /></span><div className="min-w-0"><h2 id={`st-${id}-title`}>{tr(title)}</h2>{hint && <p>{tr(hint)}</p>}</div></header>
    <div className="st-section-body">{children}</div>
  </section>;
}
function Row({ label, hint, stacked, children }: { label: string; hint?: string; stacked?: boolean; children: React.ReactNode }) {
  return <div className={cx('st-row', stacked && 'is-stacked')}><div className="min-w-0 flex-1"><p className="text-sm font-medium">{tr(label)}</p>{hint && <p className="text-xs muted">{tr(hint)}</p>}</div><div className="st-row-control">{children}</div></div>;
}
function Switch({ on, onChange, label }: { on: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx('ns-switch', on && 'is-on')} onClick={() => onChange(!on)}><span /></button>;
}
function ActionCard({ icon: Icon, title, detail, onClick }: { icon: typeof Bell; title: string; detail: string; onClick: () => void }) {
  return <button type="button" className="st-action" onClick={onClick}><span className="st-action-icon"><Icon size={18} /></span><span className="min-w-0 text-left"><b className="block truncate text-sm">{tr(title)}</b><span className="block text-xs muted">{tr(detail)}</span></span></button>;
}

function SortableCategoryRow({ category, count, onUpdate, onDelete }: { category: { id: string; icon: string; color: string; name: string }; count: number; onUpdate: (patch: { icon?: string; color?: string; name?: string }) => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id });
  const stopInteractiveDrag = (event: React.SyntheticEvent) => {
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable="true"]')) event.stopPropagation();
  };
  return <div ref={setNodeRef} {...attributes} {...listeners} onPointerDownCapture={stopInteractiveDrag} onTouchStartCapture={stopInteractiveDrag} aria-label={`${tr('Reorder')} ${category.name}`} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.65 : 1, touchAction: 'pan-y' }} className="flex min-w-0 cursor-grab items-center gap-2 rounded-xl border border-slate-200 p-2 active:cursor-grabbing dark:border-white/[.06]">
    <input aria-label={tr('Category icon')} className="w-10 rounded-lg bg-transparent text-center text-lg outline-none" value={category.icon} onChange={(e) => onUpdate({ icon: e.target.value })} />
    <input aria-label={tr('Category color')} type="color" className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent" value={category.color} onChange={(e) => onUpdate({ color: e.target.value })} />
    <input aria-label={tr('Category name')} className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={category.name} onChange={(e) => onUpdate({ name: e.target.value })} />
    <span className="text-xs muted">{count}</span>
    <button type="button" aria-label={`${tr('Delete')} ${category.name}`} className="btn-ghost !p-1.5 text-rose-500" onClick={onDelete}><Trash2 size={14} /></button>
  </div>;
}

export default function Settings() {
  const [showAllCats, setShowAllCats] = useState(false);
  const s = useStore();
  const navigate = useNavigate();
  const { user, sync, syncError, lastSynced } = useAuth();
  const ownerAdmin = useOwnerAdmin();
  const rewardPoints = s.rewardEvents.reduce((sum, event) => sum + event.points, 0);
  const categorySensors = useDragSensors('row');
  const reorderCategory = (event: DragEndEvent) => {
    const from = s.categories.findIndex((category) => category.id === event.active.id);
    const to = s.categories.findIndex((category) => category.id === event.over?.id);
    if (from >= 0 && to >= 0 && from !== to) useStore.setState((state) => ({ categories: arrayMove(state.categories, from, to) }));
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);
  const [newCat, setNewCat] = useState({ name: '', icon: '⭐', color: '#6366f1' });
  const [msg, setMsg] = useState('');
  const [backupAction, setBackupAction] = useState<'json-export' | 'csv-export' | 'json-import' | 'csv-import' | null>(null);
  const [backupPassword, setBackupPassword] = useState('');
  const [backupOtp, setBackupOtp] = useState('');
  const [backupCodeSent, setBackupCodeSent] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [importPreview, setImportPreview] = useState<{ format: 'json' | 'csv'; data: any; counts: Record<string, number> } | null>(null);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [erasePassword, setErasePassword] = useState('');
  const [eraseOtp, setEraseOtp] = useState('');
  const [erasePhrase, setErasePhrase] = useState('');
  const [eraseCodeSent, setEraseCodeSent] = useState(false);
  const [eraseBusy, setEraseBusy] = useState(false);
  const [eraseError, setEraseError] = useState('');
  const eraseCancelRef = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<string>('profile');
  useEffect(() => { if (!msg || backupAction) return; const timer = window.setTimeout(() => setMsg(''), 4000); return () => window.clearTimeout(timer); }, [msg, backupAction]);
  useEffect(() => {
    const nodes = SECTIONS.map(({ id }) => document.getElementById(`st-${id}`)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id.slice(3));
    }, { rootMargin: '-20% 0px -65% 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  useEffect(() => { document.querySelector(`.st-nav-item.is-on`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [active]);
  const erasePasswordAccount = Boolean(user && ((user.app_metadata?.providers as string[] | undefined) ?? []).some((provider) => provider === 'email' || provider === 'phone'));
  const eraseCloudAccount = Boolean(user && cloudEnabled);
  const eraseBlocked = eraseCloudAccount && sync !== 'saved';

  const openEraseDialog = () => {
    setEraseError(''); setErasePassword(''); setEraseOtp(''); setErasePhrase(''); setEraseCodeSent(false); setEraseOpen(true);
  };
  useEffect(() => {
    if (!eraseOpen) return;
    eraseCancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !eraseBusy) setEraseOpen(false);
      if (event.key === 'Tab') {
        const dialog = document.getElementById('erase-data-dialog');
        const controls = dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [eraseOpen, eraseBusy]);

  const erasePersonalSnapshot = async () => {
    if (eraseBusy || eraseBlocked) return;
    if (!eraseCloudAccount && erasePhrase !== tr('ERASE MY DATA')) { setEraseError(tr('Type the exact confirmation phrase to continue.')); return; }
    setEraseBusy(true); setEraseError('');
    try {
      if (eraseCloudAccount) {
        if (!supabase || !user) throw new Error(tr('Could not verify your account. Please try again.'));
        if (erasePasswordAccount) {
          if (!erasePassword) throw new Error(tr('Enter your current account password to continue.'));
          const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
          const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
          if (!supabaseUrl || !supabaseKey) throw new Error(tr('Could not verify your account. Please try again.'));
          const verifier = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'lifeos-erase-verification' } });
          try {
            const verification = user.email
              ? await verifier.auth.signInWithPassword({ email: user.email, password: erasePassword })
              : user.phone ? await verifier.auth.signInWithPassword({ phone: user.phone, password: erasePassword }) : null;
            if (!verification) throw new Error(tr('Could not verify your account. Please try again.'));
            if (verification.error) throw verification.error;
            if (verification.data.user?.id !== user.id) throw new Error(tr('Could not verify your account. Please try again.'));
          } finally {
            await verifier.auth.signOut({ scope: 'local' });
          }
        } else {
          if (!eraseCodeSent) {
            const { error } = await supabase.auth.reauthenticate();
            if (error) throw error;
            setEraseCodeSent(true);
            return;
          }
          if (!eraseOtp.trim()) throw new Error(tr('Enter the fresh verification code to continue.'));
          const verification = user.email
            ? await supabase.auth.verifyOtp({ email: user.email, token: eraseOtp.trim(), type: 'reauthentication' })
            : user.phone ? await supabase.auth.verifyOtp({ phone: user.phone, token: eraseOtp.trim(), type: 'reauthentication' }) : null;
          if (!verification) throw new Error(tr('Could not verify your account. Please try again.'));
          if (verification.error) throw verification.error;
        }
      }
      const current = useStore.getState();
      const snapshot = {
        categories: current.categories, items: current.items, goals: current.goals, projects: current.projects,
        habits: current.habits, journal: current.journal, albums: current.albums, settings: current.settings,
        trash: current.trash, focusSessions: current.focusSessions, rewardEvents: current.rewardEvents, study: current.study, contacts: current.contacts, schedules: current.schedules, planner: current.planner,
      };
      useStore.getState().resetAll();
      if (eraseCloudAccount) {
        const saved = await syncNow();
        if (!saved) {
          useStore.getState().importAll(snapshot);
          throw new Error(tr('Cloud could not confirm the reset snapshot. Your personal data was restored on this device; nothing was reported as erased.'));
        }
      }
      setEraseOpen(false); setErasePassword(''); setEraseOtp(''); setErasePhrase('');
      setMsg(tr('Personal snapshot erased.'));
    } catch (error) {
      setEraseError(error instanceof Error ? error.message : tr('Account verification failed. Please try again.'));
    } finally {
      setErasePassword('');
      setEraseBusy(false);
    }
  };

  const exportJSON = () => {
    const { categories, items, goals, projects, habits, journal, albums, settings, trash, focusSessions, rewardEvents, study, contacts, schedules, planner } = useStore.getState();
    download(`life-circle-backup-${today()}.json`, JSON.stringify({ version: 8, categories, items, goals, projects, habits, journal, albums, settings, trash, focusSessions, rewardEvents, study, contacts, schedules, planner }, null, 2));
  };
  const beginBackup = (action: NonNullable<typeof backupAction>) => {
    if (!user) { setMsg('Sign in before importing or exporting private account data.'); return; }
    setBackupPassword(''); setBackupOtp(''); setBackupCodeSent(false); setBackupAction(action);
  };
  const finishBackup = () => {
    const action = backupAction; setBackupAction(null); setBackupPassword(''); setBackupOtp(''); setBackupCodeSent(false);
    if (action === 'json-export') exportJSON();
    else if (action === 'csv-export') exportCSV();
    else if (action === 'json-import') fileRef.current?.click();
    else if (action === 'csv-import') csvRef.current?.click();
  };
  const verifyBackupIdentity = async () => {
    if (!supabase || !user) { setMsg('Sign in with a verified account before handling backups.'); return; }
    setBackupBusy(true);
    try {
      const providers = (user.app_metadata?.providers as string[] | undefined) ?? [];
      const hasPassword = (providers.includes('email') || providers.includes('phone')) && Boolean(user.email || user.phone);
      if (hasPassword && backupPassword) {
        const result = user.email
          ? await supabase.auth.signInWithPassword({ email: user.email, password: backupPassword })
          : await supabase.auth.signInWithPassword({ phone: user.phone!, password: backupPassword });
        if (result.error) throw result.error;
        finishBackup(); return;
      }
      if (!backupCodeSent) {
        const { error } = await supabase.auth.reauthenticate();
        if (error) throw error;
        setBackupCodeSent(true); setMsg('A fresh verification code was sent to your confirmed account contact.');
        return;
      }
      if (!backupOtp.trim()) { setMsg('Enter the verification code to continue.'); return; }
      const verified = user.email
        ? await supabase.auth.verifyOtp({ email: user.email, token: backupOtp.trim(), type: 'reauthentication' })
        : await supabase.auth.verifyOtp({ phone: user.phone!, token: backupOtp.trim(), type: 'reauthentication' });
      if (verified.error) throw verified.error;
      finishBackup();
    } catch (error) { setMsg(error instanceof Error ? error.message : 'Fresh account verification failed.'); }
    finally { setBackupBusy(false); }
  };
  const exportCSV = () => {
    const head = ['title', 'category', 'status', 'priority', 'horizon', 'type', 'dueDate', 'scheduledTime', 'tags', 'notes'];
    const rows = s.items.map((i) => [i.title, s.categories.find((c) => c.id === i.categoryId)?.name, i.status, i.priority, i.horizon, i.type, i.dueDate, i.scheduledTime ?? '', i.tags.join(';'), i.notes].map(csvEscape).join(','));
    download(`life-os-library-${today()}.csv`, [head.join(','), ...rows].join('\n'), 'text/csv');
  };
  const importJSON = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Backup must be a JSON object.');
      const supported = ['categories', 'items', 'goals', 'projects', 'habits', 'journal', 'albums', 'settings', 'trash', 'focusSessions', 'rewardEvents', 'study'];
      const present = supported.filter((key) => key in data);
      if ('study' in data && (!data.study || typeof data.study !== 'object' || Array.isArray(data.study))) throw new Error('Study backup data must be an object.');
      if (!present.length || present.some((key) => Array.isArray(data[key]) === false && key !== 'settings' && key !== 'study')) throw new Error('Backup has no valid Life OS collections.');
      const counts = Object.fromEntries(present.map((key) => [key, Array.isArray(data[key]) ? data[key].length : 1]));
      setImportPreview({ format: 'json', data, counts });
    } catch { setMsg('Invalid backup file.'); }
  };
  const importCSV = async (f: File) => {
    const rows = parseCSV(await f.text());
    if (!rows.length) return;
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const hasHeader = head.includes('title');
    const idx = (k: string) => head.indexOf(k);
    const body = hasHeader ? rows.slice(1) : rows;
    const items = body.map((r) => {
      const g = (k: string) => (hasHeader && idx(k) >= 0 ? r[idx(k)]?.trim() : undefined);
      const catName = g('category')?.toLowerCase();
      const cat = s.categories.find((c) => c.name.toLowerCase() === catName || c.id === catName);
      return {
        title: hasHeader ? g('title') ?? '' : r[0],
        categoryId: cat?.id,
        status: (g('status') as any) || undefined,
        priority: g('priority') ? (Number(g('priority')) as any) : undefined,
        horizon: (g('horizon') as any) || undefined,
        dueDate: g('duedate') || undefined,
        scheduledTime: g('scheduledtime') || undefined,
        tags: g('tags') ? g('tags')!.split(/[;|]/).map((x) => x.trim()).filter(Boolean) : [],
        notes: g('notes') ?? '',
      };
    }).filter((i) => i.title).map((i) => Object.fromEntries(Object.entries(i).filter(([, v]) => v !== undefined)) as any);
    if (!items.length) { setMsg('No importable rows were found in that CSV.'); return; }
    setImportPreview({ format: 'csv', data: items, counts: { items: items.length } });
  };

  const applyImport = (mode: 'merge' | 'replace') => {
    if (!importPreview) return;
    if (importPreview.format === 'csv') {
      if (mode === 'replace') useStore.getState().importAll({ ...useStore.getState(), items: [] });
      useStore.getState().addItems(importPreview.data);
      setMsg(`${mode === 'merge' ? 'Merged' : 'Replaced library with'} ${importPreview.data.length} CSV items.`);
    } else {
      const incoming = importPreview.data as Record<string, unknown>;
      if (mode === 'replace') useStore.getState().importAll(incoming);
      else {
        const current = useStore.getState() as unknown as Record<string, unknown>;
        const mergeRows = (before: unknown, after: unknown, childKey?: string, grandchildKey?: string): Record<string, unknown>[] => {
          const rows = (value: unknown) => Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object' && !Array.isArray(row) && typeof (row as Record<string, unknown>).id === 'string') : [];
          const byId = new Map<string, Record<string, unknown>>();
          for (const row of rows(before)) byId.set(row.id as string, { ...row });
          for (const row of rows(after)) {
            const prior = byId.get(row.id as string);
            const mergedRow = { ...prior, ...row };
            if (childKey && Array.isArray(row[childKey])) mergedRow[childKey] = mergeRows(prior?.[childKey], row[childKey], grandchildKey);
            byId.set(row.id as string, mergedRow);
          }
          return [...byId.values()];
        };
        const arrayKeys = ['categories', 'items', 'goals', 'projects', 'habits', 'journal', 'albums', 'trash', 'focusSessions', 'rewardEvents'];
        const merged: Record<string, unknown> = { ...current, ...incoming };
        for (const key of arrayKeys) if (Array.isArray(incoming[key])) {
          merged[key] = mergeRows(current[key], incoming[key]);
        }
        merged.settings = { ...(current.settings as object ?? {}), ...(incoming.settings as object ?? {}) };
        const beforeStudy = current.study && typeof current.study === 'object' ? current.study as Record<string, unknown> : {};
        const afterStudy = incoming.study && typeof incoming.study === 'object' ? incoming.study as Record<string, unknown> : {};
        if (Object.keys(afterStudy).length) {
          const study = { ...beforeStudy, ...afterStudy };
          for (const [key, child, grandchild] of [
            ['subjects', undefined, undefined], ['courses', undefined, undefined], ['chapters', undefined, undefined],
            ['topics', undefined, undefined], ['notebooks', 'pages', 'blocks'], ['canvases', 'objects', undefined],
            ['sessions', undefined, undefined], ['flashcards', 'reviewHistory', undefined],
          ] as const) if (Array.isArray(afterStudy[key])) study[key] = mergeRows(beforeStudy[key], afterStudy[key], child, grandchild);
          study.activeSession = afterStudy.activeSession ?? beforeStudy.activeSession ?? null;
          const beforePreferences = beforeStudy.preferences && typeof beforeStudy.preferences === 'object' ? beforeStudy.preferences as Record<string, unknown> : {};
          const afterPreferences = afterStudy.preferences && typeof afterStudy.preferences === 'object' ? afterStudy.preferences as Record<string, unknown> : {};
          study.preferences = { ...beforePreferences, ...afterPreferences, widgets: { ...(beforePreferences.widgets as object ?? {}), ...(afterPreferences.widgets as object ?? {}) } };
          merged.study = study;
        }
        useStore.getState().importAll(merged);
      }
      setMsg(`Backup ${mode === 'merge' ? 'merged' : 'restored'}.`);
    }
    setImportPreview(null);
  };

  const prefs = notifyPrefs(s.settings);
  const nextTheme = EARNED_THEMES.filter((item) => !isThemeUnlocked(item.id, rewardPoints)).sort((a, b) => a.points - b.points)[0];
  const prevPoints = EARNED_THEMES.filter((item) => isThemeUnlocked(item.id, rewardPoints)).reduce((max, item) => Math.max(max, item.points), 0);
  const syncLabel = !cloudEnabled ? tr('This device only') : !user ? tr('Not signed in · saved on this device') : sync === 'error' ? `${tr('Sync failed')}${syncError ? ` · ${syncError}` : ''}` : sync === 'saved' ? `${tr('Synced')}${lastSynced ? ` · ${new Date(lastSynced).toLocaleTimeString(localeForLanguage(s.settings.language), { hour: 'numeric', minute: '2-digit' })}` : ''}` : sync === 'offline' ? tr('Offline · will sync later') : sync === 'saving' ? tr('Saving…') : sync === 'loading' ? tr('Loading…') : tr('Ready');
  const counts: [string, number][] = [['Library items', s.items.length], ['Goals', s.goals.length], ['Projects', s.projects.length], ['Habits', s.habits.length], ['Diary entries', s.journal.length], ['Albums', s.albums.length], ['Contacts', s.contacts?.length ?? 0], ['Timetables', s.schedules?.length ?? 0]];
  const enableNotifications = async (enabled: boolean) => {
    if (!enabled) { s.updateSettings({ browserNotifications: false }); setMsg(tr('Device notifications are off.')); return; }
    const result = await requestPermission();
    if (result === 'granted') { s.updateSettings({ browserNotifications: true }); await showAppNotification({ title: `✅ ${tr('Notifications are on')}`, body: tr('Life OS will remind you about due work, classes, habits and people.'), tag: 'lifeos-test', url: '/settings' }); setMsg(tr('Notifications are on for this device.')); }
    else setMsg(tr(result === 'unsupported' ? 'This browser does not support notifications here. On iPhone, add Life OS to the Home Screen first.' : 'Notifications are blocked. Allow them in your browser or system settings.'));
  };

  return (
    <div className="st-page tw-root">
      <header className="st-hero">
        <span className="st-hero-glow" aria-hidden="true" />
        <ProfilePhotoControl settings={s.settings} userId={user?.id} updateSettings={s.updateSettings} />
        <div className="min-w-0 flex-1">
          <input className="st-name" value={s.settings.name} onChange={(e) => s.updateSettings({ name: e.target.value })} placeholder={tr('Your name')} aria-label={tr('Your name')} />
          <p className="truncate text-sm opacity-75">{user?.email ?? user?.phone ?? tr('Guest · data stays on this device')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={cx('st-pill', sync === 'error' ? 'is-bad' : sync === 'saved' ? 'is-good' : '')}>{sync === 'error' ? <AlertTriangle size={12} /> : <Cloud size={12} />}{syncLabel}</span>
            <span className="st-pill"><Sparkles size={12} />{rewardPoints.toLocaleString(localeForLanguage(s.settings.language))} {tr('points')}</span>
            {ownerAdmin && <span className="st-pill is-good"><ShieldCheck size={12} />{tr('Owner')}</span>}
          </div>
        </div>
      </header>
      {msg && <div className="st-toast" role="status"><Check size={15} /><span className="min-w-0 flex-1">{msg}</span><button type="button" onClick={() => setMsg('')} aria-label={tr('Dismiss')}><X size={14} /></button></div>}

      <div className="st-layout">
        <nav className="st-nav" aria-label={tr('Settings sections')}>
          {SECTIONS.map(({ id, label, icon: Icon }) => <a key={id} href={`#st-${id}`} onClick={(event) => { event.preventDefault(); document.getElementById(`st-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActive(id); }} className={cx('st-nav-item', active === id && 'is-on')} aria-current={active === id ? 'true' : undefined}><Icon size={16} /><span>{tr(label)}</span></a>)}
        </nav>

        <div className="st-sections">
          <Section id="profile" title="Profile" icon={UserRound} hint="How you appear in Life OS and shared projects.">
            <Row label="Birthday"><input className="st-input" type="date" value={s.settings.birthday ?? ''} onChange={(e) => s.updateSettings({ birthday: e.target.value || undefined })} /></Row>
            <Row label="Location"><input className="st-input" placeholder={tr('City, country')} value={s.settings.location ?? ''} onChange={(e) => s.updateSettings({ location: e.target.value || undefined })} /></Row>
            <Row label="Short bio" stacked><textarea className="input min-h-20" placeholder={tr('What matters to you?')} value={s.settings.bio ?? ''} onChange={(e) => s.updateSettings({ bio: e.target.value || undefined })} /></Row>
            <details className="st-advanced"><summary>{tr('Use a photo link instead')}</summary><input className="input mt-2" type="url" placeholder={tr('https://…')} value={s.settings.avatarUrl ?? ''} onChange={(e) => s.updateSettings({ avatarUrl: e.target.value || undefined })} /><p className="mt-1 text-xs muted">{tr('Optional external-image fallback. Private uploads are shown first.')}</p></details>
          </Section>

          <Section id="appearance" title="Appearance" icon={Palette} hint="Pick a look. Premium themes unlock as you earn points.">
            {nextTheme && !ownerAdmin && <div className="st-progress"><div className="flex items-center justify-between gap-2 text-xs"><span><b>{tr(nextTheme.title)}</b> {tr('unlocks at')} {nextTheme.points.toLocaleString(localeForLanguage(s.settings.language))}</span><span className="tabular-nums muted">{rewardPoints.toLocaleString(localeForLanguage(s.settings.language))} / {nextTheme.points.toLocaleString(localeForLanguage(s.settings.language))}</span></div><span className="st-bar"><i style={{ width: `${Math.min(100, Math.max(2, (rewardPoints - prevPoints) / Math.max(1, nextTheme.points - prevPoints) * 100))}%` }} /></span></div>}
            <div className="st-themes">
              {([
                { value: 'dark', title: 'Night glass', detail: 'Original dark theme', preview: 'linear-gradient(135deg,#182131,#0b0d12 62%,#253344)' },
                { value: 'light', title: 'Clean light', detail: 'Original bright theme', preview: 'linear-gradient(135deg,#dbeafe,#ffffff 52%,#d1fae5)' },
                ...EARNED_THEMES.map((item) => ({ value: item.id, title: item.title, detail: 'Earn this premium theme', preview: item.id === 'paper' ? 'linear-gradient(135deg,#e7dcc5,#faf7ef 52%,#d2c5aa)' : item.id === 'monochrome' ? 'linear-gradient(135deg,#080808,#3a3a3a 52%,#f7f7f7)' : item.id === 'sapphire' ? 'radial-gradient(ellipse at 78% 4%,rgba(59,130,246,.48),transparent 55%),linear-gradient(140deg,#12213e,#080d19 76%)' : 'radial-gradient(ellipse at 78% 4%,rgba(52,211,153,.42),transparent 55%),linear-gradient(140deg,#13291f,#07100c 76%)' })),
              ] as const).map((choice) => {
                const selected = s.settings.theme === choice.value;
                const milestone = EARNED_THEMES.find((item) => item.id === choice.value);
                const locked = !ownerAdmin && !isThemeUnlocked(choice.value, rewardPoints) && !selected;
                const detail = milestone ? ownerAdmin ? tr('Owner access') : `${tr(locked ? 'Unlock at' : 'Unlocked')} · ${milestone.points.toLocaleString(localeForLanguage(s.settings.language))} ${tr('points')}` : tr(choice.detail);
                return <button key={choice.value} type="button" aria-pressed={selected} aria-disabled={locked} disabled={locked} onClick={() => s.updateSettings({ theme: choice.value }, ownerAdmin)} className={cx('theme-choice st-theme', selected && 'is-selected')}>
                  <span className="st-theme-preview" style={{ background: choice.preview }} aria-hidden="true"><span /><span /><span />{locked && <i><Lock size={14} /></i>}{selected && <b><Check size={14} /></b>}</span>
                  <span className="block truncate text-sm font-semibold">{tr(choice.title)}</span>
                  <span className="block truncate text-[11px] muted">{detail}</span>
                </button>;
              })}
            </div>
          </Section>

          <Section id="preferences" title="Preferences" icon={SlidersHorizontal} hint="Language, calendar and feedback.">
            <Row label="System language" hint="Your own entries stay in the language you wrote them."><select id="system-language" className="st-input" value={s.settings.language ?? 'en'} onChange={(e) => s.updateSettings({ language: e.target.value as NonNullable<SettingsData['language']> })}>{APP_LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.native} · {language.label}</option>)}</select></Row>
            <Row label="Week starts on"><div className="tw-seg">{([['mon', 'Monday'], ['sun', 'Sunday']] as const).map(([value, label]) => <button key={value} type="button" className={cx((s.settings.weekStartsMonday ? 'mon' : 'sun') === value && 'is-on')} onClick={() => s.updateSettings({ weekStartsMonday: value === 'mon' })}>{tr(label)}</button>)}</div></Row>
            <Row label="Soft interaction sounds" hint="Focus, timers, submit and notification sounds."><Switch on={s.settings.sounds ?? false} label={tr('Soft interaction sounds')} onChange={(enabled) => { s.updateSettings({ sounds: enabled }); if (enabled) window.setTimeout(() => playFeedback('confirm'), 0); }} /></Row>
            <Row label="Temperature units"><div className="tw-seg">{([['metric', '°C'], ['imperial', '°F']] as const).map(([value, label]) => <button key={value} type="button" className={cx((s.settings.weather?.units ?? 'metric') === value && 'is-on')} onClick={() => s.updateSettings({ weather: { ...(s.settings.weather ?? {}), units: value } })}>{label}</button>)}</div></Row>
          </Section>

          <Section id="notifications" title="Notifications" icon={Bell} hint="What reaches your phone or computer, and when.">
            <NotificationSettings onEnable={(enabled) => void enableNotifications(enabled)} />
            <Row label="Weather alerts" hint="Heads-up before rain, storms, heat or cold, with advice."><Switch on={prefs.weather} label={tr('Weather alerts')} onChange={(weather) => s.updateSettings({ notify: { ...(s.settings.notify ?? {}), weather } })} /></Row>
            {prefs.weather && <Row label="Heat / cold thresholds" hint="Feels-like temperature in °C."><div className="flex items-center gap-2"><label className="st-mini">🥵<input type="number" value={prefs.hotAt} onChange={(e) => s.updateSettings({ notify: { ...(s.settings.notify ?? {}), hotAt: Number(e.target.value) || 33 } })} aria-label={tr('Hot at')} /></label><label className="st-mini">🥶<input type="number" value={prefs.coldAt} onChange={(e) => s.updateSettings({ notify: { ...(s.settings.notify ?? {}), coldAt: Number(e.target.value) } })} aria-label={tr('Cold at')} /></label></div></Row>}
          </Section>

          <Section id="weather" title="Weather" icon={CloudSun} hint={s.settings.weather?.lat !== undefined ? `${tr('Current location')}: ${s.settings.weather?.name ?? tr('My location')}` : 'Choose where your forecast and alerts come from.'}>
            <PlacePicker />
          </Section>

          <Section id="categories" title="Categories" icon={Tags} hint="Your life areas. Drag to reorder; deleting moves items to another category.">
            <DndContext sensors={categorySensors} collisionDetection={closestCenter} onDragEnd={reorderCategory}>
              <SortableContext items={s.categories.map((category) => category.id)} strategy={rectSortingStrategy}>
                <div className="grid gap-2 sm:grid-cols-2">{(showAllCats ? s.categories : s.categories.slice(0, 12)).map((category) => <SortableCategoryRow key={category.id} category={category} count={s.items.filter((item) => item.categoryId === category.id).length} onUpdate={(patch) => s.updateCategory(category.id, patch)} onDelete={() => confirm(`Delete category "${category.name}"?`) && s.deleteCategory(category.id)} />)}</div>
              </SortableContext>
            </DndContext>
            {s.categories.length > 12 && <button type="button" className="tw-link-btn mt-2" onClick={() => setShowAllCats((value) => !value)}>{showAllCats ? tr('Show fewer') : `${tr('Show all')} ${s.categories.length}`}</button>}
            <form className="st-newcat" onSubmit={(event) => { event.preventDefault(); if (newCat.name.trim()) { s.addCategory(newCat); setNewCat({ name: '', icon: '⭐', color: '#6366f1' }); } }}>
              <input className="w-10 rounded-lg bg-transparent text-center text-lg outline-none" value={newCat.icon} onChange={(e) => setNewCat({ ...newCat, icon: e.target.value })} aria-label={tr('New category icon')} />
              <input type="color" className="h-8 w-8 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent" value={newCat.color} onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} aria-label={tr('New category color')} />
              <input className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder={tr('New category name')} value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} />
              <button className="btn-primary !min-h-9 shrink-0 !px-3" type="submit" disabled={!newCat.name.trim()} aria-label={tr('Add category')}><Plus size={16} /></button>
            </form>
          </Section>

          <Section id="data" title="Data & backup" icon={Database} hint="Everything you store, and copies you can keep.">
            <div className="st-counts">{counts.map(([label, value]) => <div key={label}><b>{value}</b><span>{tr(label)}</span></div>)}</div>
            <div className="st-actions">
              <ActionCard icon={Download} title="Full backup" detail="Everything, as a JSON file" onClick={() => beginBackup('json-export')} />
              <ActionCard icon={Upload} title="Restore backup" detail="Review, then merge or replace" onClick={() => beginBackup('json-import')} />
              <ActionCard icon={FileSpreadsheet} title="Export Library" detail="Spreadsheet (CSV)" onClick={() => beginBackup('csv-export')} />
              <ActionCard icon={FileUp} title="Import CSV" detail="title, category, status, priority, dueDate, tags, notes" onClick={() => beginBackup('csv-import')} />
              <ActionCard icon={Trash2} title={`${tr('Trash')} · ${s.trash.length}`} detail="Restore or permanently delete" onClick={() => navigate('/trash')} />
              <ActionCard icon={Wand2} title="Load demo data" detail="Sample items to explore with" onClick={() => { s.loadDemo(); setMsg(tr('Demo data added.')); }} />
            </div>
            <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
            <input ref={csvRef} type="file" accept=".csv,.txt" hidden onChange={(e) => e.target.files?.[0] && importCSV(e.target.files[0])} />
          </Section>

          <Section id="privacy" title="Privacy & security" icon={ShieldCheck} hint="Where your data lives and who can see it.">
            <div className="st-safe">
              <span className="st-safe-icon"><ShieldCheck size={22} /></span>
              <div className="min-w-0"><p className="font-semibold">{tr(cloudEnabled ? 'Your data is encrypted and private' : 'Your data stays on this device')}</p><p className="text-xs muted">{tr(cloudEnabled ? 'Encrypted on the way, encrypted in storage, and locked to your account.' : 'Nothing is uploaded anywhere. Export a backup regularly.')}</p></div>
            </div>
            <ul className="st-facts">
              <li><Lock size={15} /><span><b>{tr('Encrypted on the way')}</b> — {tr('everything Life OS sends or receives travels over secure HTTPS (TLS 1.2+).')}</span></li>
              <li><Database size={15} /><span><b>{tr('Encrypted in storage')}</b> — {cloudEnabled ? tr('your cloud data, backups and photos are stored with AES-256 encryption.') : tr('in this version your data stays only in this browser. Export a backup regularly.')}</span></li>
              <li><ShieldCheck size={15} /><span><b>{tr('Locked to your account')}</b> — {user && cloudEnabled ? tr('row-level security locks every record to your account; other users can never read or change your data.') : tr('sign in to keep your data in your own locked cloud account.')}</span></li>
              <li><ImagePlus size={15} /><span><b>{tr('Private photos')}</b> — {tr('kept in a private bucket and opened only with short-lived secure links.')}</span></li>
              <li><AlertTriangle size={15} /><span><b>{tr('Keep secrets out')}</b> — {tr('don’t save passwords, card numbers or ID numbers here, and lock your phone: a copy is kept on this device for offline use.')}</span></li>
            </ul>
            <div className="st-danger">
              <div className="min-w-0 flex-1"><p className="font-semibold text-rose-600 dark:text-rose-400">{tr('Erase all data')}</p><p className="text-xs muted">{tr('Resets your personal snapshot after verifying it is you. Shared projects and public posts are not affected.')}</p></div>
              <button className="btn-danger shrink-0" type="button" disabled={eraseBlocked || eraseBusy} title={eraseBlocked ? tr('Wait until cloud sync is saved before resetting your personal snapshot.') : undefined} onClick={openEraseDialog}><Trash2 size={16} />{tr('Erase')}</button>
            </div>
          </Section>

          <Section id="shortcuts" title="Keyboard shortcuts" icon={Keyboard} hint="For laptops and tablets with a keyboard.">
            <div className="grid gap-2 sm:grid-cols-2">
              {[['N', 'Quick add'], ['⌘/Ctrl + K', 'Search & command palette'], ['G then O/T/L/G/P/C/H/I/J/S', 'Go to page'], ['⌘/Ctrl + Enter', 'Submit quick add']].map(([k, v]) => <div key={k} className="st-key"><span className="min-w-0 break-words text-sm">{tr(v)}</span><kbd>{k}</kbd></div>)}
            </div>
          </Section>
        </div>
      </div>
      {backupAction && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBackupAction(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="backup-verify-title" className="card w-full max-w-md p-5 shadow-2xl">
          <h2 id="backup-verify-title" className="text-lg font-semibold">{tr('Verify it is you')}</h2>
          <p className="mt-1 text-sm muted">{tr('Fresh account verification is required before private data import or export.')}</p>
          {(user?.app_metadata?.providers?.includes('email') || user?.app_metadata?.providers?.includes('phone')) && <label className="mt-4 block"><span className="label">{tr('Account password')}</span><input className="input" type="password" autoComplete="current-password" value={backupPassword} onChange={(event) => setBackupPassword(event.target.value)} /></label>}
          {(!user?.app_metadata?.providers?.includes('email') || backupCodeSent) && <div className="mt-4"><button className="btn-outline mb-3 w-full" type="button" disabled={backupBusy || backupCodeSent} onClick={() => void verifyBackupIdentity()}>{backupCodeSent ? tr('Verification code sent') : tr('Send fresh verification code')}</button>{backupCodeSent && <label className="block"><span className="label">{tr('Verification code')}</span><input className="input" inputMode="numeric" autoComplete="one-time-code" value={backupOtp} onChange={(event) => setBackupOtp(event.target.value)} /></label>}</div>}
          {msg && <p className="mt-3 break-words text-sm muted" role="status">{msg}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-outline" type="button" disabled={backupBusy} onClick={() => setBackupAction(null)}>{tr('Cancel')}</button>{(user?.app_metadata?.providers?.includes('email') || user?.app_metadata?.providers?.includes('phone')) && <button className="btn-primary" type="button" disabled={backupBusy || !backupPassword} onClick={() => void verifyBackupIdentity()}>{backupBusy ? tr('Verifying…') : tr('Verify and continue')}</button>}{(!(user?.app_metadata?.providers?.includes('email') || user?.app_metadata?.providers?.includes('phone')) || backupCodeSent) && <button className="btn-primary" type="button" disabled={backupBusy || !backupOtp.trim()} onClick={() => void verifyBackupIdentity()}>{backupBusy ? tr('Verifying…') : tr('Verify and continue')}</button>}</div>
        </section>
      </div>}
      {eraseOpen && <div className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !eraseBusy) setEraseOpen(false); }}>
        <section id="erase-data-dialog" role="dialog" aria-modal="true" aria-labelledby="erase-data-title" aria-describedby="erase-data-description" className="card my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto p-5 shadow-2xl sm:p-6">
          <h2 id="erase-data-title" className="text-lg font-semibold text-rose-600 dark:text-rose-400">{tr('Erase all data')}</h2>
          <p id="erase-data-description" className="mt-2 text-sm leading-6 muted">{tr('This resets your personal Life OS snapshot on this device and, for signed-in cloud accounts, saves the empty snapshot to your account. It does not delete your Supabase Auth account.')}</p>
          <p className="mt-2 rounded-lg bg-amber-500/10 p-3 text-sm leading-6 text-amber-900 dark:text-amber-200">{tr('Separately stored public posts, shared workspaces, and media resources are outside this personal snapshot reset and are not deleted.')}</p>
          {eraseCloudAccount && <>
            <p className="mt-3 text-sm muted">{tr('Confirm your identity before resetting the cloud snapshot.')}</p>
            {erasePasswordAccount
              ? <label className="mt-3 block"><span className="label">{tr('Current account password')}</span><input className="input" type="password" autoComplete="current-password" value={erasePassword} onChange={(event) => setErasePassword(event.target.value)} disabled={eraseBusy} /></label>
              : <div className="mt-3">
                {!eraseCodeSent
                  ? <button type="button" className="btn-outline" disabled={eraseBusy} onClick={() => void erasePersonalSnapshot()}>{tr('Send fresh verification code')}</button>
                  : <label className="block"><span className="label">{tr('Verification code')}</span><input className="input" inputMode="numeric" autoComplete="one-time-code" value={eraseOtp} onChange={(event) => setEraseOtp(event.target.value)} disabled={eraseBusy} /></label>}
              </div>}
          </>}
          {!eraseCloudAccount && <label className="mt-4 block"><span className="label">{tr('Type this phrase to confirm:')} <strong>{tr('ERASE MY DATA')}</strong></span><input className="input" autoComplete="off" value={erasePhrase} onChange={(event) => setErasePhrase(event.target.value)} disabled={eraseBusy} /></label>}
          {eraseCloudAccount && sync !== 'saved' && <p className="mt-3 text-sm text-rose-600 dark:text-rose-400" role="status">{tr('Reset is unavailable until cloud sync is saved and online.')}</p>}
          {eraseError && <p className="mt-3 break-words text-sm text-rose-600 dark:text-rose-400" role="alert">{eraseError}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2"><button ref={eraseCancelRef} className="btn-outline" type="button" disabled={eraseBusy} onClick={() => setEraseOpen(false)}>{tr('Cancel')}</button><button className="btn-danger" type="button" disabled={eraseBusy || eraseBlocked || (eraseCloudAccount ? (erasePasswordAccount ? !erasePassword : !eraseCodeSent || !eraseOtp.trim()) : erasePhrase !== tr('ERASE MY DATA'))} onClick={() => void erasePersonalSnapshot()}>{eraseBusy ? tr('Resetting…') : tr('Erase personal snapshot')}</button></div>
        </section>
      </div>}
      {importPreview && <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setImportPreview(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="import-preview-title" className="card w-full max-w-lg p-5 shadow-2xl">
          <h2 id="import-preview-title" className="text-lg font-semibold">{tr('Review backup before import')}</h2>
          <p className="mt-1 break-words text-sm muted">{importPreview.format === 'json' ? tr('JSON backup') : tr('CSV library import')} · {tr('Choose merge to keep current records, or replace to replace the matching data.')}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(importPreview.counts).map(([key, count]) => <div key={key} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/[.03]"><span className="block break-words capitalize muted">{key}</span><strong className="tabular-nums">{count}</strong></div>)}</div>
          <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-xs leading-5 text-amber-900 dark:text-amber-200">{importPreview.format === 'csv' ? tr('Replace affects only the Life Library items. Other account data stays unchanged.') : tr('Replace overwrites the listed account collections. Merge combines records by ID, with imported values taking precedence for matching IDs.')}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-outline" type="button" onClick={() => setImportPreview(null)}>{tr('Cancel')}</button><button className="btn-outline" type="button" onClick={() => applyImport('merge')}>{tr('Merge')}</button><button className="btn-primary" type="button" onClick={() => applyImport('replace')}>{tr('Replace')}</button></div>
        </section>
      </div>}
    </div>
  );
}


function ProfilePhotoControl({ settings, userId, updateSettings }: { settings: SettingsData; userId?: string; updateSettings: (patch: Partial<SettingsData>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | undefined>(settings.avatarUrl);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusIsError, setStatusIsError] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImageFailed(false);
    if (!settings.avatarPath || !userId) {
      setPreview(settings.avatarUrl);
      return () => { active = false; };
    }
    setPreview(undefined);
    getPrivateImageUrl(userId, settings.avatarPath).then((url) => {
      if (active) setPreview(url);
    }).catch((error) => {
      if (!active) return;
      setPreview(settings.avatarUrl);
      setStatus(error instanceof Error ? error.message : 'Could not load your private profile photo.');
    });
    return () => { active = false; };
  }, [settings.avatarPath, settings.avatarUrl, userId]);

  const upload = async (file?: File) => {
    if (!file || busy) return;
    if (!userId) {
      setStatusIsError(true);
      setStatus('Sign in to upload a private profile photo.');
      return;
    }
    setBusy(true);
    setStatusIsError(false);
    setImageFailed(false);
    let localPreview: string | undefined;
    try {
      setStatus('Preparing and compressing photo on this device…');
      const compressed = await compressImage(file);
      localPreview = URL.createObjectURL(compressed.file);
      setPreview(localPreview);
      setStatus(`Compressed ${formatBytes(compressed.originalBytes)} to ${formatBytes(compressed.file.size)}. Uploading privately…`);
      const nextPath = await uploadPrivateImage(userId, compressed.file, 'avatars');
      const nextUrl = await getPrivateImageUrl(userId, nextPath);
      const oldPath = settings.avatarPath;
      updateSettings({ avatarPath: nextPath });
      setPreview(nextUrl);
      const synced = await syncNow();
      if (!synced) {
        setStatusIsError(true);
        setStatus('Photo uploaded privately, but account sync did not finish. Retry sync before closing this page; the previous photo was kept safe.');
        return;
      }
      if (oldPath) {
        try {
          await deletePrivateImage(userId, oldPath);
        } catch {
          setStatusIsError(true);
          setStatus('Profile photo updated, but the previous private file could not be removed.');
          return;
        }
      }
      setStatusIsError(false);
      setStatus('Private profile photo updated.');
    } catch (error) {
      setStatusIsError(true);
      setPreview(settings.avatarUrl);
      if (settings.avatarPath) getPrivateImageUrl(userId, settings.avatarPath).then(setPreview).catch(() => setImageFailed(true));
      setStatus(error instanceof Error ? error.message : 'Could not update your profile photo.');
    } finally {
      if (localPreview) URL.revokeObjectURL(localPreview);
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async () => {
    if (!settings.avatarPath && !settings.avatarUrl) return;
    if (!confirm('Remove your profile photo?')) return;
    if (settings.avatarPath) {
      if (!userId) {
        setStatus('Sign in to remove your private profile photo.');
        return;
      }
      setBusy(true);
      updateSettings({ avatarPath: undefined, avatarUrl: undefined });
      const synced = await syncNow();
      if (!synced) {
        setStatusIsError(true);
        setStatus('Photo was removed on this device, but account sync did not finish. Retry sync before closing this page; the private file was kept safe.');
        setBusy(false);
        return;
      }
      try {
        await deletePrivateImage(userId, settings.avatarPath);
      } catch (error) {
          setStatusIsError(true);
          setStatus(error instanceof Error ? error.message : 'Could not remove your private profile photo.');
        setBusy(false);
        return;
      }
    }
    updateSettings({ avatarPath: undefined, avatarUrl: undefined });
    setPreview(undefined);
    setStatusIsError(false);
    setStatus('Profile photo removed.');
    setBusy(false);
  };

  return <div className="st-avatar-wrap">
    <button type="button" className="st-avatar" disabled={busy} onClick={() => input.current?.click()} aria-label={tr('Change profile photo')} title={tr('Change profile photo')}>
      {preview && !imageFailed ? <img src={preview} alt={tr('Profile preview')} onError={() => { setImageFailed(true); setStatusIsError(true); setStatus('Photo could not be displayed. Check your connection, reload the page, or upload again.'); }} referrerPolicy="no-referrer" /> : <span className="st-avatar-initial">{(settings.name || '?').trim().slice(0, 1).toUpperCase()}</span>}
      <span className={cx('st-avatar-cam', busy && 'is-busy')}><Camera size={14} /></span>
    </button>
    <input ref={input} type="file" accept="image/*,.heic,.heif" hidden onChange={(e) => upload(e.target.files?.[0])} />
    {(settings.avatarPath || settings.avatarUrl) && !busy && <button type="button" className="st-avatar-remove" onClick={remove}>{tr('Remove')}</button>}
    {status && <p className={cx('st-avatar-status', statusIsError && 'is-error')} role={statusIsError ? 'alert' : 'status'}>{status}</p>}
  </div>;
}
