// One place for route importers so pages can be lazy-loaded *and* warmed up
// before the user taps them (hover, touch, or idle time after first paint).
import { withRetry } from './chunkRecovery';

export const routeImporters = {
  '/': withRetry(() => import('../pages/Overview')),
  '/today': withRetry(() => import('../pages/Today')),
  '/library': withRetry(() => import('../pages/Library')),
  '/goals': withRetry(() => import('../pages/Goals')),
  '/projects': withRetry(() => import('../pages/Projects')),
  '/productivity': withRetry(() => import('../pages/Productivity')),
  '/notifications': withRetry(() => import('../pages/Notifications')),
  '/calendar': withRetry(() => import('../pages/Calendar')),
  '/habits': withRetry(() => import('../pages/Habits')),
  '/insights': withRetry(() => import('../pages/Insights')),
  '/journal': withRetry(() => import('../pages/Journal')),
  '/albums': withRetry(() => import('../pages/Albums')),
  '/settings': withRetry(() => import('../pages/Settings')),
  '/trash': withRetry(() => import('../pages/Trash')),
  '/admin': withRetry(() => import('../pages/AdminConsole')),
  '/study': withRetry(() => import('../pages/StudyStudio')),
  '/contacts': withRetry(() => import('../pages/Contacts')),
  '/schedule': withRetry(() => import('../pages/Schedule')),
  '/history': withRetry(() => import('../pages/History')),
  '/ask': withRetry(() => import('../pages/Ask')),
  '/developer': withRetry(() => import('../pages/Developer')),
  '/public': withRetry(() => import('../pages/PublicJournalIndex')),
} as const;

type RoutePath = keyof typeof routeImporters;
const warmed = new Set<string>();

function routeKey(path: string): RoutePath | undefined {
  const clean = (path.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/';
  if (clean in routeImporters) return clean as RoutePath;
  const first = `/${clean.split('/').filter(Boolean)[0] ?? ''}`;
  return first in routeImporters ? (first as RoutePath) : undefined;
}

/** Start downloading a page's code without rendering it. Safe to call repeatedly. */
export function prefetchRoute(path: string) {
  const key = routeKey(path);
  if (!key || warmed.has(key)) return;
  warmed.add(key);
  void routeImporters[key]().catch(() => warmed.delete(key));
}

/** Warm the most-used pages once the browser is idle, skipping slow/data-saver connections. */
export function prefetchLikelyRoutes(paths: string[]) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '')) return () => undefined;
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  const cancelIdle = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
  let index = 0;
  let handle = 0;
  const next = () => {
    if (index >= paths.length) return;
    prefetchRoute(paths[index++]);
    handle = idle ? idle(next, { timeout: 2500 }) : window.setTimeout(next, 350);
  };
  const start = window.setTimeout(() => { handle = idle ? idle(next, { timeout: 2500 }) : window.setTimeout(next, 350); }, 1200);
  return () => { window.clearTimeout(start); if (cancelIdle) cancelIdle(handle); window.clearTimeout(handle); };
}
