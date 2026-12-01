import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { useStore } from './store';
import { collectReminders, reminderTiming } from './reminders';
import { networkAttention } from './contacts';
import { dayStart, expand, localDayKey } from './schedule';
import { addDays, today } from './utils';

/** Unread team-chat messages, published by SharedMessageAlerts. */
export const useSharedUnread = create<{ count: number; set: (count: number) => void }>((set) => ({ count: 0, set: (count) => set({ count }) }));

export type NavBadge = { count: number; tone: 'alert' | 'info' };

/** Small "needs you" counts for each menu item. Recomputed when data changes and every minute. */
export function useNavBadges(): Record<string, NavBadge> {
  const items = useStore((state) => state.items);
  const goals = useStore((state) => state.goals);
  const projects = useStore((state) => state.projects);
  const habits = useStore((state) => state.habits);
  const contacts = useStore((state) => state.contacts);
  const schedules = useStore((state) => state.schedules);
  const planner = useStore((state) => state.planner);
  const shared = useSharedUnread((state) => state.count);
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => { const timer = window.setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 60000); return () => window.clearInterval(timer); }, []);

  return useMemo(() => {
    const day = today();
    const now = Date.now();
    const reminders = collectReminders({ items, goals, projects, habits, contacts: contacts ?? [] }, day);
    const urgent = reminders.filter((reminder) => ['overdue', 'today'].includes(reminderTiming(reminder, day)));
    const has = (kind: string) => urgent.filter((reminder) => reminder.kind === kind);
    const late = (rows: typeof urgent) => rows.some((reminder) => reminder.overdue);
    const out: Record<string, NavBadge> = {};
    const put = (route: string, count: number, alert = false) => { if (count > 0) out[route] = { count, tone: alert ? 'alert' : 'info' }; };

    const todayRows = has('library-item');
    put('/today', todayRows.length, late(todayRows));
    const goalRows = has('goal-date');
    put('/goals', goalRows.length, late(goalRows));
    const projectRows = [...has('project-task'), ...has('project-date')];
    put('/projects', projectRows.length + shared, shared > 0 || late(projectRows));
    const habitsLeft = habits.filter((habit) => !habit.archived && habit.frequency === 'daily' && !habit.log.includes(day)).length;
    put('/habits', habitsLeft);
    put('/contacts', networkAttention(contacts ?? [], 0).filter((row) => row.days <= 0).length, true);
    const classesLeft = (schedules ?? []).length ? expand(schedules, dayStart(day), dayStart(addDays(day, 1))).filter((occ) => !occ.event.allDay && localDayKey(occ.start) === day && occ.end.getTime() > now).length : 0;
    put('/schedule', classesLeft + (planner ?? []).filter((item) => !item.done && item.date <= day).length);
    put('/notifications', urgent.length + shared, urgent.some((reminder) => reminder.overdue) || shared > 0);
    return out;
  }, [items, goals, projects, habits, contacts, schedules, planner, shared, minute]); // eslint-disable-line react-hooks/exhaustive-deps
}

export const badgeText = (count: number) => count > 99 ? '99+' : String(count);
