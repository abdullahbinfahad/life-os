import { translate as tr } from '../lib/locales';
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronDown, Circle, Flame, FolderKanban, GripVertical, Library, Pencil, Plus, RotateCcw, Share2, Sparkles, Sunrise, Users, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { CatBadge, PRIORITY_META, Ring } from '../components/ui';
import { useCategoryMap, useStore } from '../lib/store';
import { cx, pct, streak, today, toISODate, weekCount } from '../lib/utils';
import ItemEditor from '../components/ItemEditor';
import { useAuth } from '../lib/auth';
import { cloudEnabled } from '../lib/supabase';
import { fetchMyAssignedSharedTasks, subscribeToSharedWorkspace, updateSharedTask, type AssignedSharedTask } from '../lib/sharedProjects';
import DailyWrapUp from '../components/DailyWrapUp';
import { openShareCard } from '../lib/share';
import { withRetry } from '../lib/chunkRecovery';
import './Today.css';

const ScheduleToday = lazy(withRetry(() => import('../components/ScheduleToday')));

export default function Today() {
  const { items, habits, projects, settings, toggleItemDone, updateItem, addItems, toggleHabit, updateTask } = useStore();
  const catMap = useCategoryMap();
  const { user } = useAuth();
  const [sharedTasks, setSharedTasks] = useState<AssignedSharedTask[]>([]);
  const [sharedError, setSharedError] = useState('');
  const t = today();
  const [text, setText] = useState('');
  const [suggest, setSuggest] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [showDone, setShowDone] = useState(false);
  const dragIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user || !cloudEnabled) { setSharedTasks([]); return; }
    let alive = true;
    const load = () => void fetchMyAssignedSharedTasks(user.id).then((tasks) => { if (alive) { setSharedTasks(tasks); setSharedError(''); } }).catch((error) => { if (alive) setSharedError(error instanceof Error ? error.message : tr('Shared tasks are temporarily unavailable.')); });
    load();
    const unsubscribe = subscribeToSharedWorkspace(user.id, load);
    return () => { alive = false; unsubscribe(); };
  }, [user?.id]);

  const completedToday = items.filter((i) => i.status === 'done' && (i.completedAt ? toISODate(new Date(i.completedAt)) === t : i.todayDate === t || i.dueDate === t));
  const todays = items.filter((i) => (i.todayDate === t || i.dueDate === t) && i.status !== 'done' && i.status !== 'dropped');
  const overdue = items.filter((i) => i.dueDate && i.dueDate < t && i.status !== 'done' && i.status !== 'dropped' && i.todayDate !== t);
  const projectTasks = projects.filter((p) => p.status !== 'done').flatMap((p) => p.tasks.filter((x) => x.dueDate && x.dueDate <= t && !x.done).map((x) => ({ ...x, project: p })));
  const activeHabits = habits.filter((h) => !h.archived);
  const candidates = items.filter((i) => i.todayDate !== t && (i.status === 'next' || i.status === 'active' || i.starred)).sort((a, b) => a.priority - b.priority).slice(0, 12);
  const doneCount = completedToday.length + activeHabits.filter((h) => h.log.includes(t)).length;
  const total = todays.length + completedToday.length + activeHabits.length;
  const weekDays = (() => {
    const now = new Date();
    const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday); day.setDate(monday.getDate() + i);
      const iso = toISODate(day);
      const count = items.filter((item) => item.status === 'done' && item.completedAt && toISODate(new Date(item.completedAt)) === iso).length
        + activeHabits.filter((h) => h.log.includes(iso)).length;
      return { iso, count, num: day.getDate(), name: day.toLocaleDateString(undefined, { weekday: 'short' }) };
    });
  })();

  const add = () => { if (!text.trim()) return; addItems([{ title: text, todayDate: t, status: 'next', priority: 2 }]); setText(''); };

  const moveItem = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= todays.length || to >= todays.length) return;
    const ids = [...todays.map((item) => item.id)];
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    useStore.setState((state) => {
      const selected = new Set(todays.map((item) => item.id));
      let nextIndex = 0;
      const reordered = [...state.items];
      state.items.forEach((item, index) => {
        if (selected.has(item.id)) reordered[index] = state.items.find((candidate) => candidate.id === ids[nextIndex++]) ?? item;
      });
      return { items: reordered };
    });
  };
  const finishDrag = (to: number) => {
    const from = dragIndexRef.current;
    if (from !== null) moveItem(from, to);
    dragIndexRef.current = null;
    setDragIndex(null);
    setDropIndex(null);
  };
  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (dragIndexRef.current === null) return;
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-personal-index]');
    if (row) setDropIndex(Number(row.dataset.personalIndex));
  };

  const percent = pct(doneCount, total);
  const habitsDone = activeHabits.filter((h) => h.log.includes(t)).length;
  const hour = new Date().getHours();
  const firstName = (settings.name || '').trim().split(/\s+/)[0];
  const greeting = tr(hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const summary = total === 0 ? tr('A fresh page. Pick 3–5 things that matter.') : percent >= 100 ? tr('Everything done — great day!') : `${todays.length} ${tr(todays.length === 1 ? 'thing left' : 'things left')}${overdue.length ? ` · ${overdue.length} ${tr('overdue')}` : ''}`;
  const shareDay = () => openShareCard({
    kind: tr('My day'), emoji: percent >= 100 ? '🏆' : percent >= 50 ? '🚀' : '🌅', theme: percent >= 100 ? 'midnight' : 'aurora',
    title: percent >= 100 && total > 0 ? tr('Everything done today') : `${doneCount} ${tr('of')} ${total} ${tr('done today')}`,
    subtitle: dateLabel, progress: percent, progressLabel: `${completedToday.length} ${tr(completedToday.length === 1 ? 'task' : 'tasks')} · ${habitsDone}/${activeHabits.length} ${tr('habits')}`,
    items: [...completedToday.map((i) => ({ text: i.title, done: true })), ...todays.map((i) => ({ text: i.title, done: false })), ...activeHabits.map((h) => ({ text: h.title, done: h.log.includes(t) }))],
  });

  return (
    <div className="td-page">
      <section className="td-hero" aria-label={tr('Today')}>
        <span className="td-hero-orbit" aria-hidden="true" />
        <div className="td-hero-top">
          <div className="min-w-0 flex-1">
            <p className="td-eyebrow"><Sunrise size={13} />{dateLabel}</p>
            <h1 className="td-title">{greeting}{firstName ? `, ${firstName}` : ''}</h1>
            <p className="td-summary">{summary}</p>
          </div>
          <Ring value={percent} size={86} stroke={8} color="#ffffff"><div className="text-center leading-none"><div className="text-xl font-bold">{percent}%</div><div className="mt-0.5 text-[10px] opacity-70">{doneCount}/{total}</div></div></Ring>
        </div>
        <div className="td-week" role="list" aria-label={tr('This week')}>
          {weekDays.map((d) => <div key={d.iso} role="listitem" className={cx('td-day', d.iso === t && 'is-today', d.iso > t && 'is-future')}>
            <span className="td-day-name">{d.name}</span>
            <span className="td-day-num">{d.num}</span>
            <span className="td-day-dots" aria-label={`${d.count} ${tr('completed')}`}>{Array.from({ length: Math.min(3, d.count) }, (_, i) => <i key={i} />)}</span>
          </div>)}
        </div>
        <div className="td-hero-stats">
          <span><CheckCircle2 size={14} />{completedToday.length} {tr('done')}</span>
          <span><Flame size={14} />{habitsDone}/{activeHabits.length} {tr('habits')}</span>
          {overdue.length > 0 && <span className="is-alert"><AlertTriangle size={14} />{overdue.length} {tr('overdue')}</span>}
          <button type="button" className="td-share" onClick={shareDay}><Share2 size={14} />{tr('Share my day')}</button>
        </div>
      </section>

      <div className="td-add">
        <Plus size={18} className="td-add-icon" />
        <input className="td-add-input" placeholder={tr("What must happen today?")} value={text} enterKeyHint="done" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label={tr("What must happen today?")} />
        {text.trim() ? <button type="button" className="btn-primary td-add-btn" onClick={add}>{tr('Add')}</button>
          : <button type="button" className={cx('td-lib-btn', suggest && 'is-on')} onClick={() => setSuggest(!suggest)} aria-expanded={suggest}><Library size={15} /><span>{tr('Library')}</span></button>}
      </div>
      {suggest && <div className="td-suggest">
        <p className="td-suggest-title"><Sparkles size={13} />{tr('Tap to pin to today')}</p>
        {candidates.length ? <div className="flex flex-wrap gap-1.5">
          {candidates.map((c) => <button key={c.id} type="button" onClick={() => updateItem(c.id, { todayDate: t, status: c.status === 'someday' ? 'next' : c.status })} className="td-chip"><Plus size={12} />{catMap[c.categoryId]?.icon} {c.title}</button>)}
        </div> : <p className="text-sm muted">{tr('Nothing waiting in your library.')}</p>}
      </div>}

      <div className="td-grid">
        <div className="td-main">
          <section className="td-card" aria-labelledby="td-focus">
            <header className="td-card-head"><h2 id="td-focus"><span className="td-dot" style={{ background: 'var(--accent)' }} />{tr('Focus')}</h2><span className="td-count">{todays.length}</span></header>
            {todays.length === 0 ? <div className="td-empty">
              {completedToday.length > 0 ? <><CheckCircle2 size={26} className="text-emerald-500" /><p className="font-semibold">{tr('All planned tasks are complete')}</p><p className="text-xs muted">{tr('Enjoy the rest of your day — or add one more.')}</p></>
                : <><Sunrise size={26} className="text-amber-400" /><p className="font-semibold">{tr("Nothing planned yet")}</p><p className="text-xs muted">{tr('Add a few priorities above, or pick from your library. Keep it to 3–5 important things.')}</p></>}
            </div> : <div className="td-list">
              {todays.map((i, index) => (
                <div key={i.id} data-personal-index={index} tabIndex={0} aria-label={`${tr('Reorder item')}: ${i.title}`} onPointerDown={(event) => { if ((event.target as HTMLElement).closest('button, input, textarea, select, a, [contenteditable="true"]')) return; if (event.button !== 0) return; dragIndexRef.current = index; setDragIndex(index); setDropIndex(index); event.currentTarget.setPointerCapture(event.pointerId); }} onPointerCancel={() => finishDrag(dragIndexRef.current ?? index)} onKeyDown={(event) => { if (event.key === 'ArrowUp' && index > 0) { event.preventDefault(); moveItem(index, index - 1); } else if (event.key === 'ArrowDown' && index < todays.length - 1) { event.preventDefault(); moveItem(index, index + 1); } else if (event.key === 'Home') { event.preventDefault(); moveItem(index, 0); } else if (event.key === 'End') { event.preventDefault(); moveItem(index, todays.length - 1); } }} onPointerMove={trackPointer} onPointerUp={(event) => { if (dragIndexRef.current === null) return; const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-personal-index]'); finishDrag(row ? Number(row.dataset.personalIndex) : dragIndexRef.current); }} className={cx('td-row group touch-none', dropIndex === index && dragIndex !== index && 'is-drop', dragIndex === index && 'is-dragging')}>
                  <span className="td-grip" aria-hidden="true"><GripVertical size={14} /></span>
                  <button type="button" role="checkbox" aria-checked={false} onClick={() => toggleItemDone(i.id)} className="td-check" aria-label={`${tr('Mark done')}: ${i.title}`}><Circle size={22} /></button>
                  <button type="button" className="td-row-main" onClick={() => setEditing(i.id)}>
                    <span className="td-row-title">{i.title}</span>
                    <span className="td-row-meta"><span className="td-prio" style={{ background: PRIORITY_META[i.priority].color }} />{catMap[i.categoryId] ? <CatBadge cat={catMap[i.categoryId]} /> : <span>{PRIORITY_META[i.priority].label}</span>}{i.dueDate && i.dueDate === t && <span className="td-tag">{tr('Due today')}</span>}</span>
                  </button>
                  <button title={tr("Edit item")} aria-label={`${tr("Edit item")}: ${i.title}`} onClick={() => setEditing(i.id)} className="td-icon td-hide-sm"><Pencil size={14} /></button>
                  <button title={tr("Remove from today")} aria-label={`${tr("Remove from today")}: ${i.title}`} onClick={() => updateItem(i.id, { todayDate: undefined })} className="td-icon"><X size={15} /></button>
                </div>
              ))}
            </div>}
          </section>

          {overdue.length > 0 && <section className="td-card is-alert" aria-labelledby="td-overdue">
            <header className="td-card-head"><h2 id="td-overdue"><AlertTriangle size={15} className="text-rose-500" />{tr('Overdue')}</h2><span className="td-count is-alert">{overdue.length}</span></header>
            <div className="td-list">{overdue.slice(0, 10).map((i) => <div key={i.id} className="td-row">
              <button type="button" role="checkbox" aria-checked={false} onClick={() => toggleItemDone(i.id)} className="td-check" aria-label={`${tr('Mark done')}: ${i.title}`}><Circle size={22} /></button>
              <button type="button" className="td-row-main" onClick={() => setEditing(i.id)}><span className="td-row-title">{i.title}</span><span className="td-row-meta text-rose-500">{tr('Was due')} {i.dueDate}</span></button>
              <button type="button" className="td-pill" onClick={() => updateItem(i.id, { todayDate: t })}>{tr("Do today")}</button>
            </div>)}</div>
          </section>}

          {projectTasks.length > 0 && <section className="td-card" aria-labelledby="td-proj">
            <header className="td-card-head"><h2 id="td-proj"><FolderKanban size={15} className="text-violet-500" />{tr("Project tasks due")}</h2><span className="td-count">{projectTasks.length}</span></header>
            <div className="td-list">{projectTasks.map((x) => <div key={x.id} className="td-row">
              <button type="button" role="checkbox" aria-checked={false} onClick={() => updateTask(x.project.id, x.id, { done: true })} className="td-check" aria-label={`${tr('Mark done')}: ${x.title}`}><Circle size={22} /></button>
              <span className="td-row-main"><span className="td-row-title">{x.title}</span><span className="td-row-meta">{x.project.title}</span></span>
              {x.dueDate! < t && <span className="td-tag is-alert">{tr("Overdue")}</span>}
            </div>)}</div>
          </section>}

          {user && <section className="td-card" aria-labelledby="assigned-shared-heading">
            <header className="td-card-head"><h2 id="assigned-shared-heading"><Users size={15} className="text-sky-500" />{tr('Team tasks for you')}</h2><span className="td-count">{sharedTasks.length}</span></header>
            {sharedError && <p className="mb-2 break-words text-xs text-rose-600 dark:text-rose-300">{sharedError}</p>}
            {sharedTasks.length ? <div className="td-list">{sharedTasks.map((task) => <div key={task.id} className="td-row"><button type="button" role="checkbox" aria-checked={false} aria-label={`${tr('Mark task done')}: ${task.title}`} className="td-check" onClick={() => void updateSharedTask(task.id, { status: 'done' }).then(() => setSharedTasks((current) => current.filter((item) => item.id !== task.id))).catch((error) => setSharedError(error instanceof Error ? error.message : tr('Could not update shared task.')))}><Circle size={22} /></button><span className="td-row-main"><span className="td-row-title">{task.title}</span><span className="td-row-meta">{task.project_title}{task.due_date ? ` · ${task.due_date}` : ''}</span></span></div>)}</div>
              : <p className="px-1 text-sm muted">{tr('Tasks assigned to you in shared projects will appear here.')}</p>}
          </section>}

          {completedToday.length > 0 && <section className="td-card" aria-labelledby="td-done">
            <button type="button" className="td-card-head w-full" aria-expanded={showDone} onClick={() => setShowDone((value) => !value)}><h2 id="td-done"><CheckCircle2 size={15} className="text-emerald-500" />{tr('Done today')}</h2><span className="ml-auto flex items-center gap-1.5"><span className="td-count is-good">{completedToday.length}</span><ChevronDown size={16} className={cx('transition-transform', showDone && 'rotate-180')} /></span></button>
            {showDone && <div className="td-list">{completedToday.map((i) => <div key={i.id} className="td-row is-done">
              <span className="td-check is-done"><CheckCircle2 size={22} /></span>
              <span className="td-row-main"><span className="td-row-title">{i.title}</span></span>
              <button type="button" className="td-icon" title={tr('Undo')} aria-label={`${tr('Undo')}: ${i.title}`} onClick={() => toggleItemDone(i.id)}><RotateCcw size={14} /></button>
            </div>)}</div>}
          </section>}

          <DailyWrapUp />
        </div>

        <aside className="td-side">
          <section className="td-card" aria-labelledby="td-habits">
            <header className="td-card-head"><h2 id="td-habits"><Flame size={15} className="text-orange-500" />{tr("Habits")}</h2><span className={cx('td-count', habitsDone === activeHabits.length && activeHabits.length > 0 && 'is-good')}>{habitsDone}/{activeHabits.length}</span></header>
            {activeHabits.length === 0 ? <p className="px-1 text-sm muted">{tr("No habits yet.")}</p> : <div className="td-habits">{activeHabits.map((h) => {
              const on = h.log.includes(t);
              return <button key={h.id} type="button" aria-pressed={on} onClick={() => toggleHabit(h.id, t)} className={cx('td-habit', on && 'is-on')} style={{ ['--hc' as string]: catMap[h.categoryId]?.color ?? '#22c55e' }}>
                <span className="td-habit-check">{on ? <CheckCircle2 size={18} /> : <Circle size={18} />}</span>
                <span className="td-habit-title">{h.title}</span>
                <span className="td-habit-meta">{h.frequency === 'daily' ? <><Flame size={12} />{streak(h.log)}</> : `${weekCount(h.log, t, settings.weekStartsMonday)}/${h.targetPerWeek}`}</span>
              </button>;
            })}</div>}
          </section>
          <Suspense fallback={<div className="td-card h-28 animate-pulse" />}><ScheduleToday /></Suspense>
          <div className="td-tip"><CalendarClock size={15} /><span>{tr('Drag tasks to reorder. Tap a task to edit, or the circle to finish it.')}</span></div>
        </aside>
      </div>
      <ItemEditor item={items.find((i) => i.id === editing) ?? null} onClose={() => setEditing(null)} />
    </div>
  );
}
