import { translate as tr } from '../lib/locales';
import { Copy, Download, Hash, CheckCircle2, Circle, Grid3x3, LayoutList, Library as LibIcon, Plus, Search, Sparkles, Star, Sunrise, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useDragSensors } from '../lib/dnd';
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ItemEditor from '../components/ItemEditor';
import TemplatePicker from '../components/TemplatePicker';
import { toast } from '../components/Toaster';
import { CatBadge, Empty, HORIZON_META, PageHeader, PRIORITY_META, Progress, STATUS_META, TYPE_META } from '../components/ui';
import { useCategoryMap, useStore } from '../lib/store';
import type { LifeItem } from '../lib/types';
import { csvEscape, cx, download, fmtDate, isCompletedToday, pct, today } from '../lib/utils';

const PAGE = 100;
type GroupBy = 'none' | 'category' | 'status' | 'priority' | 'horizon' | 'type';
type SortBy = 'created' | 'priority' | 'due' | 'title' | 'manual';

function SortableItem({ id, label, children, className }: { id: string; label: string; children: React.ReactNode; className?: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const stopInteractiveDrag = (event: React.SyntheticEvent) => {
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select, [contenteditable="true"]')) event.stopPropagation();
  };
  return <div ref={setNodeRef} {...attributes} {...listeners} onPointerDownCapture={stopInteractiveDrag} onTouchStartCapture={stopInteractiveDrag} aria-label={`Reorder ${label}`} className={cx(className, 'cursor-grab active:cursor-grabbing')} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined, position: 'relative', opacity: isDragging ? 0.65 : undefined, touchAction: 'pan-y' }}>
    {children}
  </div>;
}

export default function Library() {
  const { items, categories, updateItems, deleteItems, restoreItems, duplicateItems, addTagToItems, removeTagFromItems, toggleItemDone, updateItem } = useStore();
  const allTags = useMemo(() => [...new Set(items.flatMap((i) => i.tags))].sort(), [items]);
  const [tag, setTag] = useState('all');
  const catMap = useCategoryMap();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('open');
  const [prio, setPrio] = useState('all');
  const [horizon, setHorizon] = useState('all');
  const [starredOnly, setStarredOnly] = useState(false);
  const [groupBy, setGroupBy] = useState<GroupBy>('category');
  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<LifeItem | null>(null);
  const [picker, setPicker] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [inline, setInline] = useState('');
  const sensors = useDragSensors('row');

  useEffect(() => setQ(params.get('q') ?? ''), [params]);
  useEffect(() => setLimit(PAGE), [q, cat, status, prio, horizon, starredOnly, tag]);
  // keyboard: Esc clears selection, Ctrl/⌘+A selects all filtered
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = (e.target as HTMLElement)?.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      if (e.key === 'Escape') setSel(new Set());
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); setSel(new Set(filteredRef.current.map((i) => i.id))); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const filtered = useMemo(() => {
    const lq = q.toLowerCase();
    const t = today();
    let r = items.filter((i) =>
      (!lq || i.title.toLowerCase().includes(lq) || i.notes.toLowerCase().includes(lq) || i.tags.some((t) => t.toLowerCase().includes(lq))) &&
      (cat === 'all' || i.categoryId === cat) &&
      // Tasks finished today live in History, not in this completed list.
      (status === 'all' || (status === 'open' ? i.status !== 'done' && i.status !== 'dropped' : status === 'done' ? i.status === 'done' && !isCompletedToday(i, t) : i.status === status)) &&
      (prio === 'all' || i.priority === Number(prio)) &&
      (horizon === 'all' || i.horizon === horizon) &&
      (!starredOnly || i.starred) &&
      (tag === 'all' || i.tags.includes(tag)));
    r = [...r].sort((a, b) => {
      if (sortBy === 'priority') return a.priority - b.priority || Number(b.starred) - Number(a.starred);
      if (sortBy === 'due') return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'manual') return items.indexOf(a) - items.indexOf(b);
      return b.createdAt.localeCompare(a.createdAt);
    });
    return r;
  }, [items, q, cat, status, prio, horizon, starredOnly, sortBy, tag]);

  const filteredRef = useRef(filtered);
  filteredRef.current = filtered;
  const visible = filtered.slice(0, limit);
  const reorderVisible = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = visible.findIndex((item) => item.id === active.id);
    const to = visible.findIndex((item) => item.id === over.id);
    if (from < 0 || to < 0) return;
    const reorderedIds = arrayMove(visible.map((item) => item.id), from, to);
    useStore.setState((state) => {
      const slots = new Set(visible.map((item) => item.id));
      const replacements = new Map(reorderedIds.map((id) => [id, state.items.find((item) => item.id === id)!]));
      let index = 0;
      return { items: state.items.map((item) => slots.has(item.id) ? replacements.get(reorderedIds[index++])! : item) };
    });
    setSortBy('manual');
    setGroupBy('none');
  };
  const filtersOn = q || cat !== 'all' || status !== 'open' || prio !== 'all' || horizon !== 'all' || starredOnly || tag !== 'all';
  const clearFilters = () => { setQ(''); setCat('all'); setStatus('open'); setPrio('all'); setHorizon('all'); setStarredOnly(false); setTag('all'); };
  const exportSelected = () => {
    const rows = items.filter((i) => sel.has(i.id));
    const head = ['title', 'category', 'status', 'priority', 'horizon', 'type', 'dueDate', 'tags', 'notes'];
    download(`life-circle-selection-${today()}.csv`, [head.join(','), ...rows.map((i) => [i.title, catMap[i.categoryId]?.name, i.status, i.priority, i.horizon, i.type, i.dueDate, i.tags.join(';'), i.notes].map(csvEscape).join(','))].join('\n'), 'text/csv');
  };
  const groups = useMemo(() => {
    if (groupBy === 'none') return [{ key: 'all', label: `All items`, color: '#6366f1', items: visible }];
    const m = new Map<string, LifeItem[]>();
    visible.forEach((i) => { const k = String(i[groupBy as keyof LifeItem]); m.set(k, [...(m.get(k) ?? []), i]); });
    return [...m.entries()].map(([k, list]) => {
      if (groupBy === 'category') return { key: k, label: `${catMap[k]?.icon ?? ''} ${catMap[k]?.name ?? 'Uncategorized'}`, color: catMap[k]?.color ?? '#64748b', items: list };
      if (groupBy === 'status') return { key: k, label: STATUS_META[k].label, color: STATUS_META[k].color, items: list };
      if (groupBy === 'priority') return { key: k, label: PRIORITY_META[+k].label, color: PRIORITY_META[+k].color, items: list };
      if (groupBy === 'horizon') return { key: k, label: HORIZON_META[k], color: '#8b5cf6', items: list };
      return { key: k, label: TYPE_META[k], color: '#06b6d4', items: list };
    }).sort((a, b) => a.label.localeCompare(b.label));
  }, [visible, groupBy, catMap]);

  const toggleSel = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const ids = [...sel];
  const doneTodayCount = items.filter((i) => isCompletedToday(i, today())).length;
  const done = items.filter((i) => i.status === 'done' && !isCompletedToday(i, today())).length;
  const markItemDone = (id: string, wasDone: boolean) => {
    toggleItemDone(id);
    toast(wasDone ? 'Plan moved back to open items.' : 'Plan marked complete.', { label: 'Undo', run: () => toggleItemDone(id) });
  };

  const addInline = () => {
    const titles = inline.split('\n').map((t) => t.trim()).filter(Boolean);
    if (!titles.length) return;
    useStore.getState().addItems(titles.map((title) => ({ title, categoryId: cat !== 'all' ? cat : 'experiences' })));
    setInline('');
  };

  return (
    <div>
      <PageHeader title={tr("Life Library")} subtitle={`All goals, ideas, and experiences · ${items.length} items · ${done} done`}
        actions={<>
          <button className="btn-outline" onClick={() => setPicker(true)}><Sparkles size={16} /> {tr("Browse ideas")}</button>
          <button className="btn-primary" onClick={() => window.dispatchEvent(new Event('lifeos:quickadd'))}><Plus size={16} /> {tr("Add items")}</button>
        </>} />

      <section className="card mb-4 p-4 sm:p-5" aria-label={tr("Whole-life planning horizons")}>
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="font-semibold">{tr("Plan across your whole life")}</h2><p className="mt-1 break-words text-sm muted">{tr("Capture what matters, choose when it fits, and mark it complete as you live it.")}</p></div>
          <div className="mobile-choice-rail max-w-full gap-2 pb-1 text-xs">
            <button className={cx('rounded-full px-3 py-1.5 font-medium', status === 'open' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-white/[.06] dark:text-slate-200')} onClick={() => setStatus('open')}>{tr("Open ·")}{items.filter((i) => i.status !== 'done' && i.status !== 'dropped').length}</button>
            <button className={cx('rounded-full px-3 py-1.5 font-medium', status === 'done' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-white/[.06] dark:text-slate-200')} onClick={() => setStatus('done')}>{tr("Completed ·")}{done}</button>
            <button className={cx('rounded-full px-3 py-1.5 font-medium', status === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-white/[.06] dark:text-slate-200')} onClick={() => setStatus('all')}>{tr("Everything")}</button>
          </div>
        </div>
        <div className="horizon-rail mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Object.entries(HORIZON_META).map(([key, label]) => {
            const inHorizon = items.filter((i) => i.horizon === key);
            const horizonDone = inHorizon.filter((i) => i.status === 'done').length;
            const selected = horizon === key;
            return <button key={key} aria-pressed={selected} onClick={() => setHorizon(selected ? 'all' : key)} className={cx('horizon-choice min-w-0 rounded-xl border p-3 text-left transition hover:border-indigo-400', selected ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-200 dark:border-white/[.08]')}>
              <span className="block break-words text-sm font-semibold">{label}</span>
              <span className="mt-1 block text-xs muted">{inHorizon.length} {tr("plans ·")}{horizonDone} {tr("done")}</span>
              <Progress value={pct(horizonDone, inHorizon.length)} className="mt-2" color="#22c55e" />
            </button>;
          })}
        </div>
      </section>

      {items.length > 0 && (
        <div className="card mb-4 flex items-center gap-4 p-4">
          <div className="text-sm font-medium">{tr("Life completion")}</div>
          <Progress value={pct(done, items.length)} className="flex-1" />
          <div className="text-sm font-semibold">{pct(done, items.length)}%</div>
        </div>
      )}

      {/* category chips */}
      <div className="mb-3 flex max-w-full flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1">
        <button onClick={() => setCat('all')} className={cx('chip shrink-0 whitespace-nowrap px-3 py-1.5 text-sm', cat === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-200/60 dark:bg-white/[.06]')}>{tr("All ·")}{items.length}</button>
        {categories.map((c) => {
          const n = items.filter((i) => i.categoryId === c.id).length;
          return (
            <button key={c.id} onClick={() => setCat(c.id)} className="chip shrink-0 whitespace-nowrap px-3 py-1.5 text-sm"
              style={cat === c.id ? { background: c.color, color: 'white' } : { background: c.color + '1a', color: c.color }}>
              {c.icon} {c.name} · {n}
            </button>
          );
        })}
      </div>

      {/* filters */}
      <div className="library-filter-rail card mb-4 flex min-w-0 flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="absolute left-3 top-2.5 muted" />
          <input className="input pl-9" placeholder={tr("Search title, notes, tags…")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">{tr("Open")}</option><option value="all">{tr("All statuses")}</option>
          {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input !w-auto" value={prio} onChange={(e) => setPrio(e.target.value)}>
          <option value="all">{tr("Any priority")}</option>
          {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input !w-auto" value={horizon} onChange={(e) => setHorizon(e.target.value)}>
          <option value="all">{tr("Any horizon")}</option>
          {Object.entries(HORIZON_META).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input !w-auto" value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
          <option value="none">{tr("No grouping")}</option><option value="category">{tr("Group: Category")}</option><option value="status">{tr("Group: Status")}</option>
          <option value="priority">{tr("Group: Priority")}</option><option value="horizon">{tr("Group: Horizon")}</option><option value="type">{tr("Group: Type")}</option>
        </select>
        <select className="input !w-auto" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
          <option value="priority">{tr("Sort: Priority")}</option><option value="due">{tr("Sort: Due date")}</option><option value="created">{tr("Sort: Newest")}</option><option value="title">{tr("Sort: A–Z")}</option><option value="manual">{tr("Sort: Manual order")}</option>
        </select>
        {allTags.length > 0 && (
          <select className="input !w-auto" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="all">{tr("Any tag")}</option>
            {allTags.map((t) => <option key={t} value={t}>#{t}</option>)}
          </select>
        )}
        {filtersOn && <button className="btn-ghost text-xs" onClick={clearFilters}><X size={14} /> {tr("Clear filters")}</button>}
        <button className={cx('btn-outline', starredOnly && '!border-amber-400 text-amber-500')} onClick={() => setStarredOnly(!starredOnly)}><Star size={15} /></button>
        <div className="flex rounded-xl border border-slate-200 p-0.5 dark:border-white/10">
          <button className={cx('rounded-lg p-1.5', view === 'list' && 'bg-slate-200 dark:bg-white/10')} onClick={() => setView('list')}><LayoutList size={16} /></button>
          <button className={cx('rounded-lg p-1.5', view === 'grid' && 'bg-slate-200 dark:bg-white/10')} onClick={() => setView('grid')}><Grid3x3 size={16} /></button>
        </div>
      </div>

      {status === 'done' && doneTodayCount > 0 && (
        <p className="mb-4 text-sm muted">
          {doneTodayCount} {tr(doneTodayCount === 1 ? 'task finished today lives in' : 'tasks finished today live in')} <Link to="/history" className="font-medium text-emerald-600 hover:underline">{tr('History')}</Link>
        </p>
      )}

      {/* inline add */}
      <div className="mb-4 flex gap-2">
        <input className="input" placeholder={`Type and press Enter to add${cat !== 'all' ? ` to ${catMap[cat]?.name}` : ''}…`} value={inline}
          onChange={(e) => setInline(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addInline()}
          onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.includes('\n')) { e.preventDefault(); setInline(t); } }} />
        <button className="btn-primary" onClick={addInline}><Plus size={16} /></button>
      </div>

      {/* bulk bar */}
      {sel.size > 0 && (
        <div className="sticky top-16 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-indigo-600 p-3 text-sm text-white shadow-xl shadow-indigo-600/30 lg:top-4">
          <span className="font-semibold">{sel.size} {tr("selected")}</span>
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => setSel(new Set(filtered.map((i) => i.id)))}>{tr("Select all")} {filtered.length}</button>
          <span className="mx-1 h-5 w-px bg-white/30" />
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => { updateItems(ids, { todayDate: today(), status: 'next' }); setSel(new Set()); }}><Sunrise size={14} className="inline" /> {tr("To Today")}</button>
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => { updateItems(ids, { status: 'done' }); setSel(new Set()); }}>{tr("Mark done")}</button>
          <select className="rounded-lg bg-white/15 px-2 py-1 outline-none [&>option]:text-black" value="" onChange={(e) => { e.target.value && updateItems(ids, { status: e.target.value as any }); setSel(new Set()); }}>
            <option value="">{tr("Status…")}</option>{Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="rounded-lg bg-white/15 px-2 py-1 outline-none [&>option]:text-black" value="" onChange={(e) => { e.target.value && updateItems(ids, { categoryId: e.target.value }); setSel(new Set()); }}>
            <option value="">{tr("Move to…")}</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <select className="rounded-lg bg-white/15 px-2 py-1 outline-none [&>option]:text-black" value="" onChange={(e) => { e.target.value && updateItems(ids, { priority: Number(e.target.value) as any }); setSel(new Set()); }}>
            <option value="">{tr("Priority…")}</option>{Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="rounded-lg bg-white/15 px-2 py-1 outline-none [&>option]:text-black" value="" onChange={(e) => { e.target.value && updateItems(ids, { horizon: e.target.value as any }); setSel(new Set()); }}>
            <option value="">{tr("Horizon…")}</option>{Object.entries(HORIZON_META).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => { updateItems(ids, { starred: true }); setSel(new Set()); }}><Star size={14} className="inline" /> {tr("Star")}</button>
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => { const t = prompt('Add tag to selected items:'); if (t) { addTagToItems(ids, t); toast(`Tagged ${ids.length} items #${t.replace(/^#/, '')}`); } }}><Hash size={14} className="inline" /> {tr("Add tag")}</button>
          {allTags.length > 0 && (
            <select className="rounded-lg bg-white/15 px-2 py-1 outline-none [&>option]:text-black" value="" onChange={(e) => { if (e.target.value) { removeTagFromItems(ids, e.target.value); toast(`Removed #${e.target.value}`); } }}>
              <option value="">{tr("Remove tag…")}</option>{allTags.map((t) => <option key={t} value={t}>#{t}</option>)}
            </select>
          )}
          <input type="date" title={tr("Set due date")} className="rounded-lg bg-white/15 px-2 py-0.5 outline-none [color-scheme:dark]" onChange={(e) => { updateItems(ids, { dueDate: e.target.value || undefined }); toast(`Due date set on ${ids.length} items`); }} />
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={() => { duplicateItems(ids); toast(`Duplicated ${ids.length} items`); setSel(new Set()); }}><Copy size={14} className="inline" /> {tr("Duplicate")}</button>
          <button className="rounded-lg bg-white/15 px-2.5 py-1 hover:bg-white/25" onClick={exportSelected}><Download size={14} className="inline" /> {tr("CSV")}</button>
          <button className="rounded-lg bg-rose-500 px-2.5 py-1 hover:bg-rose-400" onClick={() => { const removed = deleteItems(ids); setSel(new Set()); toast(`Deleted ${removed.length} items`, { label: 'Undo', run: () => restoreItems(removed) }); }}><Trash2 size={14} className="inline" /> {tr("Delete")}</button>
          <button className="ml-auto rounded-lg p-1 hover:bg-white/20" onClick={() => setSel(new Set())}><X size={16} /></button>
        </div>
      )}

      {items.length === 0 ? (
        <Empty icon={<LibIcon size={28} />} title={tr("Start your whole-life plan")} text="Add a goal, experience, skill, or idea; choose a time horizon and mark it done when you get there."
          action={<div className="flex flex-wrap justify-center gap-2"><button className="btn-primary" onClick={() => window.dispatchEvent(new Event('lifeos:quickadd'))}><Plus size={16} /> {tr("Add your first plan")}</button>
            <button className="btn-outline" onClick={() => setPicker(true)}><Sparkles size={16} /> {tr("Browse ideas")}</button></div>} />
      ) : filtered.length === 0 ? (
        <Empty icon={<Search size={28} />} title={tr("No matching items")} text="Try clearing some filters." />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorderVisible}><SortableContext items={visible.map((item) => item.id)} strategy={view === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}><div className="space-y-6">
          {groups.map((g) => (
            <section key={g.key}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
                <h3 className="font-semibold">{g.label}</h3>
                <span className="text-xs muted">{g.items.length}</span>
                <button className="ml-auto text-xs text-indigo-500 hover:underline" onClick={() => setSel((s) => { const n = new Set(s); g.items.forEach((i) => n.add(i.id)); return n; })}>{tr("select group")}</button>
              </div>
              <div className={view === 'grid' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'card divide-y divide-slate-100 overflow-hidden dark:divide-white/[.05]'}>
                {g.items.map((i) => view === 'list' ? (
                  <SortableItem key={i.id} id={i.id} label={i.title} className={cx('group flex min-h-11 items-center gap-2 px-3 py-1 transition hover:bg-slate-50 dark:hover:bg-white/[.02]', sel.has(i.id) && 'bg-indigo-500/5')}>
                    <input type="checkbox" checked={sel.has(i.id)} onChange={() => toggleSel(i.id)} className="h-4 w-4 accent-indigo-600" />
                    <button title={i.status === 'done' ? 'Mark as open' : 'Mark complete'} aria-label={i.status === 'done' ? `Mark ${i.title} as open` : `Mark ${i.title} complete`} onClick={() => markItemDone(i.id, i.status === 'done')} className={cx('tap-check', i.status === 'done' && 'is-done')}>
                      {i.status === 'done' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                    </button>
                    <button onClick={() => setEditing(i)} className={cx('min-h-10 min-w-0 flex-1 truncate text-left text-sm', i.status === 'done' && 'line-through muted')}>
                      {i.title}
                      {(i.checklist?.length ?? 0) > 0 && <span className="ml-2 text-xs muted">☑ {i.checklist!.filter((c) => c.done).length}/{i.checklist!.length}</span>}
                      {i.tags.slice(0, 3).map((t) => <span key={t} className="ml-1.5 text-xs text-indigo-400">#{t}</span>)}
                    </button>
                    <div className="hidden items-center gap-1.5 md:flex">
                      {groupBy !== 'category' && <CatBadge cat={catMap[i.categoryId]} />}
                      {i.todayDate === today() && <span className="chip bg-amber-500/15 text-amber-500">{tr("Today")}</span>}
                      {i.dueDate && <span className="chip bg-slate-200/70 dark:bg-white/[.06]">{fmtDate(i.dueDate)}</span>}
                      {groupBy !== 'status' && <span className="chip" style={{ background: STATUS_META[i.status].color + '1f', color: STATUS_META[i.status].color }}>{STATUS_META[i.status].label}</span>}
                      <span className="chip w-8 justify-center" style={{ color: PRIORITY_META[i.priority].color, background: PRIORITY_META[i.priority].color + '1a' }}>{tr("P")}{i.priority}</span>
                    </div>
                    <button onClick={() => updateItem(i.id, { starred: !i.starred })} className={i.starred ? 'text-amber-400' : 'text-slate-300 opacity-0 group-hover:opacity-100 dark:text-slate-600'}><Star size={16} fill={i.starred ? 'currentColor' : 'none'} /></button>
                  </SortableItem>
                ) : (
                  <SortableItem key={i.id} id={i.id} label={i.title} className="relative">
                    <div className="mb-2 flex items-center gap-2">
                      <input type="checkbox" checked={sel.has(i.id)} onChange={() => toggleSel(i.id)} className="h-4 w-4 accent-indigo-600" />
                      <CatBadge cat={catMap[i.categoryId]} />
                      <button onClick={() => updateItem(i.id, { starred: !i.starred })} className={cx('ml-auto', i.starred ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600')}><Star size={16} fill={i.starred ? 'currentColor' : 'none'} /></button>
                    </div>
                    <button onClick={() => setEditing(i)} className={cx('block text-left font-medium', i.status === 'done' && 'line-through muted')}>{i.title}</button>
                    {i.notes && <p className="mt-1 line-clamp-2 text-xs muted">{i.notes}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="chip" style={{ background: STATUS_META[i.status].color + '1f', color: STATUS_META[i.status].color }}>{STATUS_META[i.status].label}</span>
                      <span className="chip bg-slate-200/70 dark:bg-white/[.06]">{HORIZON_META[i.horizon]}</span>
                      <button title={i.status === 'done' ? 'Mark as open' : 'Mark complete'} aria-label={i.status === 'done' ? `Mark ${i.title} as open` : `Mark ${i.title} complete`} onClick={() => markItemDone(i.id, i.status === 'done')} className={cx('tap-check ml-auto -mr-2', i.status === 'done' && 'is-done')}>{i.status === 'done' ? <CheckCircle2 size={20} /> : <Circle size={20} />}</button>
                    </div>
                  </SortableItem>
                ))}
              </div>
            </section>
          ))}
          {filtered.length > limit && (
            <div className="text-center"><button className="btn-outline" onClick={() => setLimit(limit + PAGE * 2)}>{tr("Show more (")}{filtered.length - limit} {tr("remaining)")}</button></div>
          )}
        </div></SortableContext></DndContext>
      )}
      <ItemEditor item={editing} onClose={() => setEditing(null)} />
      <TemplatePicker open={picker} onClose={() => setPicker(false)} />
    </div>
  );
}
