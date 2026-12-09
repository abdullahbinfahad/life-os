// Native (Android) notifications via Capacitor Local Notifications.
// Only loaded in the app build (dynamically imported behind
// import.meta.env.VITE_NATIVE), so web and Cloudflare builds never bundle it.
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { AppNotification } from './notify';
import { notifyPrefs } from './notify';
import { collectReminders } from './reminders';
import type { Contact, Goal, Habit, LifeItem, Project, Settings } from './types';

let channelReady = false;
async function ensureChannel() {
  if (channelReady) return;
  try {
    await LocalNotifications.createChannel({
      id: 'lifeos-reminders',
      name: 'Life OS reminders',
      description: 'Reminders, due items, habits and daily digest',
      importance: 5, // IMPORTANCE_HIGH → heads-up pop + sound
      visibility: 1,
      vibration: true,
    });
  } catch { /* channels unsupported on older Android */ }
  channelReady = true;
}

export async function ensureNativeNotifyPermission(): Promise<boolean> {
  try {
    let p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
    await ensureChannel();
    return p.display === 'granted';
  } catch { return false; }
}

// Stable positive 31-bit id from a string key.
function idFor(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return (Math.abs(h) % 2000000000) + 1;
}

/** Show a notification immediately (used while the app is open). */
export async function showNativeNotification(note: AppNotification): Promise<boolean> {
  if (!(await ensureNativeNotifyPermission())) return false;
  try {
    await LocalNotifications.schedule({
      notifications: [{
        id: idFor('now:' + note.tag),
        channelId: 'lifeos-reminders',
        title: note.title,
        body: note.body,
        extra: { url: note.url, reminderId: note.reminderId },
      } as LocalNotificationSchema],
    });
    return true;
  } catch { return false; }
}

interface SchedulableState {
  items: LifeItem[];
  goals: Goal[];
  projects: Project[];
  habits: Habit[];
  contacts?: Contact[];
  settings: Settings;
}

/**
 * Pre-schedule upcoming reminders as OS alarms so they fire even when the app is
 * fully closed. Re-run whenever the data changes: we clear the old schedule and
 * lay down a fresh one.
 */
export async function scheduleNativeReminders(state: SchedulableState): Promise<void> {
  if (!(await ensureNativeNotifyPermission())) return;
  try {
    await cancelAllScheduled();
    const prefs = notifyPrefs(state.settings);
    if (state.settings.browserNotifications === false) return;

    const [dh, dm] = (prefs.digestTime || '08:00').split(':').map((n) => parseInt(n, 10));
    const reminders = collectReminders({ items: state.items, goals: state.goals, projects: state.projects, habits: state.habits, contacts: state.contacts });
    const now = Date.now();
    const seen = new Set<number>();
    const notifications: LocalNotificationSchema[] = [];

    for (const r of reminders) {
      if (!r.dueDate) continue;
      if (prefs.contacts === false && r.contactId) continue;
      const at = new Date(`${r.dueDate}T00:00:00`);
      at.setHours(Number.isFinite(dh) ? dh : 8, Number.isFinite(dm) ? dm : 0, 0, 0);
      if (at.getTime() <= now) continue; // only future alarms
      const id = idFor('rem:' + r.id);
      if (seen.has(id)) continue;
      seen.add(id);
      notifications.push({
        id,
        channelId: 'lifeos-reminders',
        title: `⏰ ${r.title}`,
        body: r.detail || 'Due today in Life OS',
        schedule: { at, allowWhileIdle: true },
        extra: { url: r.route, reminderId: r.id },
      });
      if (notifications.length >= 60) break; // keep within the OS pending-alarm budget
    }

    if (notifications.length) await LocalNotifications.schedule({ notifications });
  } catch { /* scheduling is best-effort */ }
}

export async function cancelAllScheduled(): Promise<void> {
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
  } catch { /* ignore */ }
}
