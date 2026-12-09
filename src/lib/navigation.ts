import {
  BarChart3,
  BookOpen,
  ContactRound,
  Bell,
  CalendarClock,
  CalendarDays,
  FolderKanban,
  GraduationCap,
  Globe2,
  History,
  Images,
  LayoutDashboard,
  Library,
  Repeat,
  Settings,
  Sunrise,
  Target,
  Timer,
  type LucideIcon,
} from 'lucide-react';

export type NavigationIconName =
  | 'layout-dashboard'
  | 'sunrise'
  | 'library'
  | 'target'
  | 'folder-kanban'
  | 'graduation-cap'
  | 'calendar-days'
  | 'repeat'
  | 'bar-chart-3'
  | 'book-open'
  | 'history'
  | 'images'
  | 'globe-2'
  | 'settings'
  | 'timer'
  | 'bell'
  | 'contact-round'
  | 'calendar-clock';

export interface NavigationItem {
  to: string;
  label: string;
  icon: NavigationIconName;
  visible: boolean;
}

export interface DefaultNavigationItem extends NavigationItem {
  desc: string;
}

/** Safe, client-side presentation registry. The database independently validates these names. */
export const NAVIGATION_ICONS: Record<NavigationIconName, LucideIcon> = {
  'layout-dashboard': LayoutDashboard,
  sunrise: Sunrise,
  library: Library,
  target: Target,
  'folder-kanban': FolderKanban,
  'graduation-cap': GraduationCap,
  'calendar-days': CalendarDays,
  repeat: Repeat,
  'bar-chart-3': BarChart3,
  'book-open': BookOpen,
  history: History,
  images: Images,
  'globe-2': Globe2,
  settings: Settings,
  timer: Timer,
  bell: Bell,
  'contact-round': ContactRound,
  'calendar-clock': CalendarClock,
};

export const NAVIGATION_ICON_NAMES = Object.keys(NAVIGATION_ICONS) as NavigationIconName[];

/** The only routes which may be published through the global navigation configuration. */
export const DEFAULT_NAVIGATION: DefaultNavigationItem[] = [
  { to: '/', label: 'Overview', desc: 'Your current life at a glance', icon: 'layout-dashboard', visible: true },
  { to: '/today', label: 'Today', desc: 'Immediate priorities and actions', icon: 'sunrise', visible: true },
  { to: '/history', label: 'History', desc: 'Finished tasks, newest first', icon: 'history', visible: false },
  { to: '/schedule', label: 'Schedule', desc: 'Class routine, work shifts and planner', icon: 'calendar-clock', visible: true },
  { to: '/habits', label: 'Habits', desc: 'Recurring actions and consistency', icon: 'repeat', visible: true },
  { to: '/study', label: 'Study Studio', desc: 'Focused learning, notes, and recall', icon: 'graduation-cap', visible: true },
  { to: '/library', label: 'Life Library', desc: 'All goals, ideas, and experiences', icon: 'library', visible: true },
  { to: '/goals', label: 'Goals', desc: 'Outcomes, milestones, and progress', icon: 'target', visible: true },
  { to: '/projects', label: 'Projects', desc: 'Plans, tasks, and dependencies', icon: 'folder-kanban', visible: true },
  { to: '/contacts', label: 'Contacts', desc: 'Your network: people, details, follow-ups', icon: 'contact-round', visible: true },
  { to: '/productivity', label: 'Productivity', desc: 'Focus sessions and personal progress', icon: 'timer', visible: true },
  { to: '/notifications', label: 'Reminders', desc: 'Due and unfinished personal work', icon: 'bell', visible: true },
  { to: '/calendar', label: 'Calendar & Timeline', desc: 'Deadlines and life horizons', icon: 'calendar-days', visible: true },
  { to: '/insights', label: 'Insights', desc: 'Progress and patterns over time', icon: 'bar-chart-3', visible: true },
  { to: '/journal', label: 'Personal Diary', desc: 'Reflections and memories', icon: 'book-open', visible: true },
  { to: '/albums', label: 'Albums', desc: 'Memory tree and life moments', icon: 'images', visible: true },
  { to: '/public', label: 'Public Journal', desc: 'Read published reflections', icon: 'globe-2', visible: true },
  { to: '/developer', label: 'AI & API', desc: 'Connect your AI assistant or agent', icon: 'globe-2', visible: true },
  { to: '/settings', label: 'Settings', desc: 'Templates, imports, exports, privacy', icon: 'settings', visible: true },
];

export const SAFE_NAVIGATION_ROUTES = DEFAULT_NAVIGATION.map((item) => item.to);

const LEGACY_DEFAULT_ORDER = [
  '/', '/today', '/library', '/goals', '/projects', '/productivity', '/notifications',
  '/calendar', '/habits', '/insights', '/journal', '/albums', '/public', '/settings',
];
const PROMOTED_DEFAULT_ORDER = [
  '/', '/today', '/habits', '/library', '/goals', '/projects', '/productivity', '/notifications',
  '/calendar', '/insights', '/journal', '/albums', '/public', '/settings',
];

/** Upgrade only known seeded menus; never overwrite custom menu choices. */
export function upgradeLegacyDefaultNavigation(items: NavigationItem[]): NavigationItem[] {
  const defaultOrders = [LEGACY_DEFAULT_ORDER, PROMOTED_DEFAULT_ORDER];
  // The journal was renamed to Personal Diary; a stored menu carrying the old
  // label is still a known seeded menu and must upgrade to the new defaults.
  const legacyLabels: Record<string, string[]> = { '/journal': ['Journal'] };
  const isKnownDefault = defaultOrders.some((order) => items.length === order.length && items.every((item, index) => {
    const expected = DEFAULT_NAVIGATION.find((entry) => entry.to === order[index]);
    const labelMatches = item.label === expected?.label || (legacyLabels[item.to] ?? []).includes(item.label);
    return item.to === order[index] && labelMatches && item.icon === expected?.icon && item.visible === expected?.visible;
  }));
  return isKnownDefault
    ? DEFAULT_NAVIGATION.map(({ to, label, icon, visible }) => ({ to, label, icon, visible }))
    : items;
}

export function isNavigationIconName(value: unknown): value is NavigationIconName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NAVIGATION_ICONS, value);
}

export function isSafeNavigationRoute(value: unknown): value is string {
  return typeof value === 'string' && SAFE_NAVIGATION_ROUTES.includes(value);
}

/**
 * Treat public configuration as untrusted presentation data even though the server validates it.
 * Invalid or empty configurations are ignored so the app remains navigable.
 */
export function normalizeNavigationItems(value: unknown): NavigationItem[] | null {
  const candidate = Array.isArray(value)
    ? value
    : value && typeof value === 'object' && Array.isArray((value as { items?: unknown }).items)
      ? (value as { items: unknown[] }).items
      : null;
  if (!candidate?.length) return null;

  const items: NavigationItem[] = [];
  for (const item of candidate) {
    if (!item || typeof item !== 'object') return null;
    const next = item as Record<string, unknown>;
    if (!isSafeNavigationRoute(next.to) || !isNavigationIconName(next.icon) || typeof next.visible !== 'boolean' || typeof next.label !== 'string') return null;
    const label = next.label.trim();
    if (!label || label.length > 80) return null;
    items.push({ to: next.to, label, icon: next.icon, visible: next.visible });
  }
  return items;
}

export function defaultNavigationItems(): NavigationItem[] {
  return DEFAULT_NAVIGATION.map(({ to, label, icon, visible }) => ({ to, label, icon, visible }));
}

export function navigationDescription(route: string): string {
  return DEFAULT_NAVIGATION.find((item) => item.to === route)?.desc ?? 'Life OS page';
}

export function defaultNavigationItemFor(route: string): NavigationItem | null {
  const item = DEFAULT_NAVIGATION.find((candidate) => candidate.to === route);
  return item ? { to: item.to, label: item.label, icon: item.icon, visible: item.visible } : null;
}
