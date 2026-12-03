import { translate as tr } from '../lib/locales';
import { CheckCircle2, ChevronLeft, ChevronRight, History as HistoryIcon, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CatBadge, Empty, PageHeader } from '../components/ui';
import ItemEditor from '../components/ItemEditor';
import { useCategoryMap, useStore } from '../lib/store';
import { addDays, cx, fmtDate, isCompletedToday, today, toISODate } from '../lib/utils';
import './History.css';

const PAGE_SIZE = 20;

function completionKey(item: { completedAt?: string; dueDate?: string; todayDate?: string; createdAt: string }): string {
  return item.completedAt ?? item.dueDate ?? item.todayDate ?? item.createdAt;
}

function completionLabel(item: { completedAt?: string; dueDate?: string; todayDate?: string }, t: string): string {
  const iso = item.completedAt ? toISODate(new Date(item.completedAt)) : item.dueDate ?? item.todayDate;
  if (!iso) return tr('Done');
  if (iso === t) return tr('Today');
  if (iso === addDays(t, -1)) return tr('Yesterday');
  return fmtDate(iso);
}

/** Page numbers to show: all when few, otherwise first, last and a window around the current page. */
function pageNumbers(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const window: (number | '…')[] = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);
  if (start > 1) window.push('…');
  for (let i = start; i <= end; i++) window.push(i);
  if (end < total - 2) window.push('…');
  window.push(total - 1);
  return window;
}

export default function History() {
  const { items, toggleItemDone } = useStore();
  const catMap = useCategoryMap();
  const t = today();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  // Every finished task, newest first. This is the full history: tasks finished
  // today show here instead of in the Life Library completed list, and older
  // completions stay reachable through the pages below.
  const done = useMemo(
    () => items.filter((i) => i.status === 'done').sort((a, b) => completionKey(b).localeCompare(completionKey(a))),
    [items],
  );
  const todayCount = useMemo(() => done.filter((i) => isCompletedToday(i, t)).length, [done, t]);
  const totalPages = Math.max(1, Math.ceil(done.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = done.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <div className="hs-page">
      <PageHeader
        title={tr('History')}
        subtitle={`${done.length} ${tr(done.length === 1 ? 'completed task' : 'completed tasks')}${todayCount > 0 ? ` · ${todayCount} ${tr('today')}` : ''}`}
      />
      {done.length === 0 ? (
        <Empty icon={<HistoryIcon size={28} />} title={tr('Nothing completed yet')} text={tr('Tasks you finish will show up here, newest first.')} />
      ) : (
        <section className="card hs-card" aria-label={tr('History')}>
          <div className="hs-list">
            {visible.map((i) => (
              <div key={i.id} className="hs-row is-done">
                <span className="hs-check is-done"><CheckCircle2 size={22} /></span>
                <button type="button" className="hs-row-main" onClick={() => setEditing(i.id)}>
                  <span className="hs-row-title">{i.title}</span>
                  <span className="hs-row-meta">
                    {catMap[i.categoryId] && <CatBadge cat={catMap[i.categoryId]} />}
                    <span>{completionLabel(i, t)}</span>
                  </span>
                </button>
                <button type="button" className="hs-icon" title={tr('Undo')} aria-label={`${tr('Undo')}: ${i.title}`} onClick={() => toggleItemDone(i.id)}>
                  <RotateCcw size={14} />
                </button>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="hs-pages" aria-label={tr('History pages')}>
              <button type="button" className="hs-page-btn" disabled={safePage === 0} aria-label={tr('Previous page')} onClick={() => setPage(safePage - 1)}>
                <ChevronLeft size={16} />
              </button>
              {pageNumbers(safePage, totalPages).map((p, index) =>
                p === '…' ? (
                  <span key={`gap-${index}`} className="hs-page-gap">…</span>
                ) : (
                  <button key={p} type="button" aria-current={p === safePage ? 'page' : undefined} className={cx('hs-page-btn', p === safePage && 'is-current')} onClick={() => setPage(p)}>
                    {p + 1}
                  </button>
                ),
              )}
              <button type="button" className="hs-page-btn" disabled={safePage === totalPages - 1} aria-label={tr('Next page')} onClick={() => setPage(safePage + 1)}>
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
          <p className="hs-count">
            {done.length > 0 && `${safePage * PAGE_SIZE + 1}–${Math.min(done.length, (safePage + 1) * PAGE_SIZE)} ${tr('of')} ${done.length}`}
          </p>
        </section>
      )}
      <ItemEditor item={items.find((i) => i.id === editing) ?? null} onClose={() => setEditing(null)} />
    </div>
  );
}
