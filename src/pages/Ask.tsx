import { ArrowDown, ArrowLeft, ArrowUp, BarChart3, Check, Copy, Eye, EyeOff, Link2, ListPlus, Lock, MessageSquareQuote, Pencil, Plus, Share2, Trash2, Users, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, PageHeader } from '../components/ui';
import { AskInput } from '../components/AskInputs';
import { useAuth } from '../lib/auth';
import { cloudEnabled } from '../lib/supabase';
import { useStore } from '../lib/store';
import { translate as tr } from '../lib/locales';
import { cx, uid } from '../lib/utils';
import { openShareCard, SHARE_THEMES, type ShareTheme } from '../lib/share';
import {
  deleteForm, deleteResponse, listForms, listResponses, QUESTION_BANK, responseCounts, saveForm, shareLink, TEMPLATES, templateQuestions, TYPE_LABELS,
  STORY_CAPTIONS, type AskAnswer, type AskForm, type AskQuestion, type AskResponse, type AskType, type NameMode,
} from '../lib/ask';
import './Ask.css';

const SEEN_KEY = 'lifeos-ask-seen';
const loadSeen = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch { return {}; } };
const markSeen = (formId: string) => { try { const seen = loadSeen(); seen[formId] = new Date().toISOString(); localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch { /* ignore */ } };

type View = { kind: 'list' } | { kind: 'edit'; form: AskForm; isNew: boolean } | { kind: 'results'; form: AskForm };

export default function Ask() {
  const { user } = useAuth();
  const ownerName = useStore((state) => state.settings.name);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [forms, setForms] = useState<AskForm[]>([]);
  const [counts, setCounts] = useState<Record<string, { total: number; latest: string | null }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [picker, setPicker] = useState(false);
  const [linkFor, setLinkFor] = useState<AskForm | null>(null);

  const refresh = useCallback(async () => {
    if (!user || !cloudEnabled) { setLoading(false); return; }
    setLoading(true); setError('');
    try { const [list, totals] = await Promise.all([listForms(), responseCounts()]); setForms(list); setCounts(totals); }
    catch (reason) { setError((reason as Error).message); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);

  const startNew = (templateId: string) => {
    const template = TEMPLATES.find((item) => item.id === templateId) ?? TEMPLATES[0];
    setPicker(false);
    setView({ kind: 'edit', isNew: true, form: { id: '', title: template.title, intro: template.intro, owner_name: ownerName || '', questions: templateQuestions(template), name_mode: 'optional', is_open: true } });
  };

  if (!cloudEnabled || !user) return <div><PageHeader title={tr('Ask about yourself')} subtitle={tr('Collect honest answers from friends with a private link.')} />
    <div className="card mx-auto max-w-lg p-6 text-center"><p className="text-4xl">🪞</p><p className="mt-2 font-semibold">{tr('Sign in to create a link')}</p><p className="mt-1 text-sm muted">{tr('Answers are stored in your private cloud account, so you need to be signed in.')}</p></div></div>;

  if (view.kind === 'edit') return <Builder initial={view.form} isNew={view.isNew} onCancel={() => setView({ kind: 'list' })} onSaved={(saved) => { setView({ kind: 'list' }); void refresh(); if (view.isNew) setLinkFor(saved); }} />;
  if (view.kind === 'results') return <Results form={view.form} onBack={() => { setView({ kind: 'list' }); void refresh(); }} onEdit={() => setView({ kind: 'edit', form: view.form, isNew: false })} />;

  const seen = loadSeen();
  return <div className="ak-owner">
    <PageHeader title={tr('Ask about yourself')} subtitle={tr('Send a link. Friends answer — named or anonymous. See yourself through their eyes.')} actions={<button type="button" className="btn-primary" onClick={() => setPicker(true)}><Plus size={16} />{tr('New form')}</button>} />
    {error && <p className="mb-3 break-words rounded-xl bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
    {loading ? <div className="grid gap-3">{[0, 1].map((n) => <div key={n} className="card h-24 animate-pulse" />)}</div>
      : forms.length === 0 ? <section className="card ak-empty">
        <p className="text-4xl">🪞</p><h2 className="mt-2 text-lg font-semibold">{tr('How do others see you?')}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm muted">{tr('Create a short form — 5 good things, things to improve, personality questions — and share the link. Anyone can answer, no account needed.')}</p>
        <button type="button" className="btn-primary mt-4" onClick={() => setPicker(true)}><Plus size={16} />{tr('Create my first form')}</button>
      </section>
      : <div className="grid gap-3 md:grid-cols-2">{forms.map((form) => {
        const count = counts[form.id]?.total ?? 0;
        const fresh = counts[form.id]?.latest && (!seen[form.id] || counts[form.id]!.latest! > seen[form.id]);
        return <article key={form.id} className="card ak-form-card">
          <div className="flex items-start gap-3">
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { markSeen(form.id); setView({ kind: 'results', form }); }}>
              <p className="truncate font-semibold">{form.title}</p>
              <p className="mt-0.5 text-xs muted">{form.questions.length} {tr('questions')} · {tr(form.name_mode === 'anonymous' ? 'Anonymous' : form.name_mode === 'required' ? 'Names required' : 'Name optional')}{!form.is_open && ` · ${tr('Closed')}`}</p>
            </button>
            <button type="button" className={cx('ak-count', fresh && 'is-new')} onClick={() => { markSeen(form.id); setView({ kind: 'results', form }); }}><b>{count}</b>{tr(count === 1 ? 'answer' : 'answers')}{fresh && <i>{tr('new')}</i>}</button>
          </div>
          <div className="ak-actions">
            <button type="button" className="ak-act" onClick={() => setLinkFor(form)}><Link2 size={14} />{tr('Link')}</button>
            <button type="button" className="ak-act" onClick={() => { markSeen(form.id); setView({ kind: 'results', form }); }}><BarChart3 size={14} />{tr('Results')}</button>
            <button type="button" className="ak-act" onClick={() => setView({ kind: 'edit', form, isNew: false })}><Pencil size={14} />{tr('Edit')}</button>
            <button type="button" className="ak-act" onClick={() => void saveForm({ ...form, is_open: !form.is_open }).then(refresh).catch((reason) => setError(reason.message))}>{form.is_open ? <EyeOff size={14} /> : <Eye size={14} />}{tr(form.is_open ? 'Close' : 'Reopen')}</button>
            <button type="button" className="ak-act is-danger" aria-label={tr('Delete form')} onClick={() => { if (window.confirm(tr('Delete this form and all its answers?'))) void deleteForm(form.id).then(refresh).catch((reason) => setError(reason.message)); }}><Trash2 size={14} /></button>
          </div>
        </article>;
      })}</div>}

    <Modal open={picker} onClose={() => setPicker(false)} title={tr('Start from')}>
      <div className="grid gap-2">{TEMPLATES.map((template) => <button key={template.id} type="button" className="ak-template" onClick={() => startNew(template.id)}>
        <span className="text-2xl">{template.emoji}</span><span className="min-w-0 flex-1 text-left"><b>{tr(template.name)}</b><small>{tr(template.blurb)}</small></span>{template.picks.length > 0 && <span className="ak-pill">{template.picks.length}</span>}
      </button>)}</div>
    </Modal>
    <LinkDialog form={linkFor} onClose={() => setLinkFor(null)} />
  </div>;
}

function LinkDialog({ form, onClose }: { form: AskForm | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [caption, setCaption] = useState(0);
  const [cardTheme, setCardTheme] = useState<ShareTheme>('aurora');
  if (!form) return null;
  const link = shareLink(form.id);
  const text = `${form.title} — ${tr('answer here (no account needed)')}: ${link}`;
  const pick = STORY_CAPTIONS[caption];
  const makeCard = () => {
    // Copy the link too, so adding Instagram's link sticker is one paste.
    void navigator.clipboard?.writeText(link).catch(() => undefined);
    openShareCard({ invite: true, kind: 'Ask me', emoji: pick.emoji, title: pick.text, theme: cardTheme, link, format: 'story' });
  };
  return <Modal open onClose={() => { setCopied(false); onClose(); }} title={tr('Share your link')}>
    <div className="ak-share-card-promo">
      <div className="ak-scp-text"><p className="font-semibold">{tr('Share as a story card')}</p><p className="text-xs muted">{tr('A bold card for Instagram, WhatsApp status or any social app.')}</p></div>
      <span className="ak-scp-emoji" aria-hidden="true">{pick.emoji}</span>
    </div>
    <p className="ak-scp-label">{tr('Caption')}</p>
    <div className="ak-caption-row">{STORY_CAPTIONS.map((item, index) => <button key={item.text} type="button" className={cx('ak-caption-chip', caption === index && 'is-on')} onClick={() => setCaption(index)}>{item.emoji} {tr(item.text)}</button>)}</div>
    <div className="ak-scp-themes" role="radiogroup" aria-label={tr('Card style')}>{SHARE_THEMES.map((item) => <button key={item.id} type="button" role="radio" aria-checked={cardTheme === item.id} title={tr(item.label)} aria-label={tr(item.label)} className={cx('sh-swatch', cardTheme === item.id && 'is-on')} style={{ background: item.swatch }} onClick={() => setCardTheme(item.id)}>{cardTheme === item.id && <Check size={14} />}</button>)}</div>
    <button type="button" className="btn-primary ak-scp-make" onClick={makeCard}><Share2 size={16} />{tr('Create story card')}</button>
    <p className="ak-scp-tip">{tr('On Instagram: post the card to your story, then add the Link sticker — your link is already copied, so just paste it.')}</p>

    <div className="ak-scp-divider"><span>{tr('or share the link')}</span></div>
    <div className="ak-linkbox"><input readOnly value={link} onFocus={(event) => event.currentTarget.select()} aria-label={tr('Form link')} /></div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button type="button" className="btn-outline justify-center" onClick={() => void navigator.clipboard?.writeText(link).then(() => setCopied(true))}>{copied ? <Check size={16} /> : <Copy size={16} />}{tr(copied ? 'Copied' : 'Copy link')}</button>
      <button type="button" className="btn-outline justify-center" onClick={() => { if (navigator.share) void navigator.share({ title: form.title, text, url: link }).catch(() => undefined); else void navigator.clipboard?.writeText(text).then(() => setCopied(true)); }}><Share2 size={16} />{tr('Send link')}</button>
    </div>
    <a className="mt-3 block text-center text-xs text-indigo-500" href={link} target="_blank" rel="noreferrer">{tr('Preview the form')}</a>
  </Modal>;
}

/* ------------------------------ Builder ------------------------------ */

function Builder({ initial, isNew, onCancel, onSaved }: { initial: AskForm; isNew: boolean; onCancel: () => void; onSaved: (form: AskForm) => void }) {
  const [form, setForm] = useState<AskForm>(initial);
  const [bank, setBank] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [preview, setPreview] = useState<Record<string, AskAnswer | undefined>>({});
  const set = (patch: Partial<AskForm>) => setForm((current) => ({ ...current, ...patch }));
  const setQ = (id: string, patch: Partial<AskQuestion>) => set({ questions: form.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) });
  const move = (index: number, delta: number) => { const list = [...form.questions]; const [item] = list.splice(index, 1); list.splice(index + delta, 0, item); set({ questions: list }); };
  const addQuestion = (question: Omit<AskQuestion, 'id'>) => { const q = { ...question, id: uid() }; set({ questions: [...form.questions, q] }); return q.id; };
  const titles = new Set(form.questions.map((q) => q.title));

  const save = async () => {
    if (!form.questions.length) { setError(tr('Add at least one question.')); return; }
    const bad = form.questions.find((q) => !q.title.trim() || ((q.type === 'choice' || q.type === 'multi') && (q.options ?? []).filter(Boolean).length < 2));
    if (bad) { setOpen(bad.id); setError(tr('Each question needs a title, and choices need at least 2 options.')); return; }
    setBusy(true); setError('');
    try { onSaved(await saveForm({ ...form, id: isNew ? undefined : form.id, questions: form.questions.map((q) => ({ ...q, title: q.title.trim(), options: q.options?.map((o) => o.trim()).filter(Boolean) })) })); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  };

  return <div className="ak-owner">
    <div className="mb-4 flex items-center gap-2">
      <button type="button" className="btn-ghost !p-2" onClick={onCancel} aria-label={tr('Back')}><ArrowLeft size={18} /></button>
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{tr(isNew ? 'New form' : 'Edit form')}</h1>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => void save()}><Check size={16} />{busy ? tr('Saving…') : tr(isNew ? 'Create link' : 'Save')}</button>
    </div>
    {error && <p className="mb-3 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
    <section className="card ak-b-card">
      <div className="ak-label">{tr('Top of your page')} <small className="muted">{tr('Tap the text to edit it — this is exactly what people see first.')}</small>
        <div className="ak-hero-edit">
          <div className="ak-art is-small" aria-hidden="true"><span className="ak-art-ring ak-anim" /><span className="ak-art-ring is-2 ak-anim" /><span className="ak-art-core ak-anim">💬</span></div>
          <textarea className="ak-hero-title-input" rows={1} maxLength={120} value={form.title} placeholder={tr('What do you think about me?')} aria-label={tr('Headline')} onChange={(event) => set({ title: event.target.value.replace(/\n/g, ' ') })} />
          <textarea className="ak-hero-intro-input" rows={2} maxLength={1000} value={form.intro} placeholder={tr('Add a short message (optional)')} aria-label={tr('Message')} onChange={(event) => set({ intro: event.target.value })} />
          <p className="ak-meta-line"><Lock size={12} />{tr('Private · No account needed')}</p>
        </div>
      </div>
      <div className="ak-label">{tr('Names')}
        <div className="ak-seg" role="radiogroup">{([['optional', 'Optional'], ['required', 'Required'], ['anonymous', 'Anonymous only']] as [NameMode, string][]).map(([mode, label]) => <button key={mode} type="button" role="radio" aria-checked={form.name_mode === mode} className={cx(form.name_mode === mode && 'is-on')} onClick={() => set({ name_mode: mode })}>{tr(label)}</button>)}</div>
        <small className="muted">{tr(form.name_mode === 'anonymous' ? 'No name is asked — people feel free to be honest.' : form.name_mode === 'required' ? 'Everyone must add their name.' : 'People choose whether to add their name.')}</small>
      </div>
    </section>

    <div className="mb-2 mt-5 flex items-center justify-between"><h2 className="font-semibold">{tr('Questions')} <span className="muted">· {form.questions.length}</span></h2>
      <div className="flex gap-2"><button type="button" className="btn-outline !py-1.5 text-sm" onClick={() => setBank(true)}><ListPlus size={15} />{tr('Question bank')}</button><button type="button" className="btn-ghost !py-1.5 text-sm" onClick={() => setOpen(addQuestion({ type: 'text', title: '', emoji: '💬' }))}><Plus size={15} />{tr('Custom')}</button></div></div>
    <div className="grid gap-2">{form.questions.map((q, index) => <section key={q.id} className={cx('card ak-q-edit', open === q.id && 'is-open')}>
      <div className="flex items-center gap-2">
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === q.id ? null : q.id)}>
          <p className="truncate text-sm font-semibold"><span className="mr-1.5">{q.emoji || '💬'}</span>{q.title || tr('Untitled question')}{q.required && <span className="ak-req">{tr('required')}</span>}</p>
          <p className="text-[11px] muted">{tr(TYPE_LABELS[q.type])}{q.type === 'list' ? ` · ${q.count ?? 5}` : ''}</p>
        </button>
        <button type="button" className="ak-icon" disabled={index === 0} onClick={() => move(index, -1)} aria-label={tr('Move up')}><ArrowUp size={14} /></button>
        <button type="button" className="ak-icon" disabled={index === form.questions.length - 1} onClick={() => move(index, 1)} aria-label={tr('Move down')}><ArrowDown size={14} /></button>
        <button type="button" className="ak-icon is-danger" onClick={() => set({ questions: form.questions.filter((item) => item.id !== q.id) })} aria-label={tr('Remove question')}><X size={15} /></button>
      </div>
      {open === q.id && <div className="ak-q-body">
        <div className="flex gap-2"><input className="input !w-14 text-center" maxLength={4} value={q.emoji ?? ''} aria-label={tr('Emoji')} onChange={(event) => setQ(q.id, { emoji: event.target.value })} /><input className="input flex-1" maxLength={200} value={q.title} placeholder={tr('Your question')} onChange={(event) => setQ(q.id, { title: event.target.value })} /></div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto" value={q.type} onChange={(event) => { const type = event.target.value as AskType; setQ(q.id, { type, count: type === 'list' ? q.count ?? 5 : undefined, options: type === 'choice' || type === 'multi' ? (q.options?.length ? q.options : ['Option 1', 'Option 2']) : undefined, low: type === 'scale' ? q.low ?? 'Low' : undefined, high: type === 'scale' ? q.high ?? 'High' : undefined }); }}>{(Object.keys(TYPE_LABELS) as AskType[]).map((type) => <option key={type} value={type}>{tr(TYPE_LABELS[type])}</option>)}</select>
          {q.type === 'list' && <label className="flex items-center gap-1.5 text-sm">{tr('Lines')}<input type="number" min={1} max={10} className="input !w-16" value={q.count ?? 5} onChange={(event) => setQ(q.id, { count: Math.max(1, Math.min(10, Number(event.target.value) || 1)) })} /></label>}
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={!!q.required} onChange={(event) => setQ(q.id, { required: event.target.checked })} />{tr('Required')}</label>
        </div>
        {q.type === 'scale' && <div className="grid grid-cols-2 gap-2"><input className="input" value={q.low ?? ''} placeholder={tr('1 means…')} onChange={(event) => setQ(q.id, { low: event.target.value })} /><input className="input" value={q.high ?? ''} placeholder={tr('10 means…')} onChange={(event) => setQ(q.id, { high: event.target.value })} /></div>}
        {(q.type === 'choice' || q.type === 'multi') && <label className="ak-label">{tr('Options (one per line)')}<textarea className="input min-h-24" value={(q.options ?? []).join('\n')} onChange={(event) => setQ(q.id, { options: event.target.value.split('\n').slice(0, 20) })} /></label>}
        <div className="ak-preview"><p className="text-[11px] font-semibold uppercase tracking-wide muted">{tr('Preview')}</p><AskInput question={q} value={preview[q.id]} onChange={(value) => setPreview((current) => ({ ...current, [q.id]: value }))} /></div>
      </div>}
    </section>)}</div>
    {!form.questions.length && <p className="card p-5 text-center text-sm muted">{tr('No questions yet — open the question bank.')}</p>}

    <Modal open={bank} onClose={() => setBank(false)} title={tr('Question bank')} wide>
      <div className="grid gap-4">{QUESTION_BANK.map((group) => <div key={group.group}>
        <h3 className="mb-2 text-sm font-semibold">{tr(group.group)}</h3>
        <div className="grid gap-1.5 sm:grid-cols-2">{group.items.map((item) => { const added = titles.has(item.title); return <button key={item.title} type="button" disabled={added} className={cx('ak-bank-item', added && 'is-added')} onClick={() => addQuestion(item)}>
          <span className="text-lg">{item.emoji}</span><span className="min-w-0 flex-1 text-left"><span className="block text-sm">{tr(item.title)}</span><small className="muted">{tr(TYPE_LABELS[item.type])}</small></span>{added ? <Check size={15} className="text-emerald-500" /> : <Plus size={15} />}
        </button>; })}</div>
      </div>)}</div>
    </Modal>
  </div>;
}

/* ------------------------------ Results ------------------------------ */

const STOP = new Set('a an the and or but of to in on at for with is are was were be very so my your his her its it you me i he she they them that this as by from not too more most really just quite always'.split(' '));
const words = (texts: string[]) => {
  const counts = new Map<string, number>();
  texts.forEach((text) => text.toLowerCase().split(/[^\p{L}\p{N}'-]+/u).filter((w) => w.length > 2 && !STOP.has(w)).forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1)));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
};
const who = (response: AskResponse) => `${response.responder_name || tr('Anonymous')}${response.relation ? ` · ${tr(response.relation)}` : ''}`;
const answerText = (value: AskAnswer) => (Array.isArray(value) ? value.join('\n') : String(value));

function Results({ form, onBack, onEdit }: { form: AskForm; onBack: () => void; onEdit: () => void }) {
  const [responses, setResponses] = useState<AskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'summary' | 'people'>('summary');
  const [linkOpen, setLinkOpen] = useState(false);
  useEffect(() => { listResponses(form.id).then(setResponses).catch((reason) => setError(reason.message)).finally(() => setLoading(false)); markSeen(form.id); }, [form.id]);

  const shareAnswer = (q: AskQuestion, response: AskResponse, value: AskAnswer) => openShareCard({
    kind: tr('What people say'), emoji: q.emoji || '💬', theme: 'aurora', title: tr(q.title),
    subtitle: `— ${who(response)}`,
    ...(Array.isArray(value) ? { items: value.map((text) => ({ text, done: true })) } : typeof value === 'number' ? { progress: value * 10, progressLabel: `${value}/10${q.low && q.high ? ` (${q.low} → ${q.high})` : ''}` } : { text: String(value) }),
  });

  return <div className="ak-owner">
    <div className="mb-4 flex items-center gap-2">
      <button type="button" className="btn-ghost !p-2" onClick={onBack} aria-label={tr('Back')}><ArrowLeft size={18} /></button>
      <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold">{form.title}</h1><p className="text-xs muted">{responses.length} {tr(responses.length === 1 ? 'answer' : 'answers')}{!form.is_open && ` · ${tr('Closed')}`}</p></div>
      <button type="button" className="btn-ghost !p-2" onClick={onEdit} aria-label={tr('Edit form')}><Pencil size={16} /></button>
      <button type="button" className="btn-primary !py-2" onClick={() => setLinkOpen(true)}><Link2 size={15} />{tr('Link')}</button>
    </div>
    <div className="ak-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={tab === 'summary'} className={cx(tab === 'summary' && 'is-on')} onClick={() => setTab('summary')}><BarChart3 size={14} />{tr('Summary')}</button>
      <button type="button" role="tab" aria-selected={tab === 'people'} className={cx(tab === 'people' && 'is-on')} onClick={() => setTab('people')}><Users size={14} />{tr('People')} <span className="ak-pill">{responses.length}</span></button>
    </div>
    {error && <p className="mb-3 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
    {loading ? <div className="card h-40 animate-pulse" />
      : responses.length === 0 ? <section className="card ak-empty"><p className="text-4xl">📭</p><p className="mt-2 font-semibold">{tr('No answers yet')}</p><p className="mt-1 text-sm muted">{tr('Send your link to a few people you trust.')}</p><button type="button" className="btn-primary mt-4" onClick={() => setLinkOpen(true)}><Share2 size={15} />{tr('Share link')}</button></section>
      : tab === 'summary' ? <div className="grid gap-3">{form.questions.map((q) => <QuestionSummary key={q.id} q={q} responses={responses} onShare={shareAnswer} />)}</div>
      : <div className="grid gap-3">{responses.map((response) => <article key={response.id} className="card ak-person">
        <header className="flex items-center gap-2"><span className="ak-avatar">{(response.responder_name || '?').slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{who(response)}</p><p className="text-[11px] muted">{new Date(response.created_at).toLocaleString()}</p></div>
          <button type="button" className="ak-icon is-danger" aria-label={tr('Delete answer')} onClick={() => { if (window.confirm(tr('Delete this answer?'))) void deleteResponse(response.id).then(() => setResponses((list) => list.filter((item) => item.id !== response.id))).catch((reason) => setError(reason.message)); }}><Trash2 size={14} /></button></header>
        <div className="mt-2 grid gap-2">{form.questions.filter((q) => response.answers[q.id] !== undefined).map((q) => <div key={q.id} className="ak-ans">
          <p className="ak-ans-q">{q.emoji} {q.title}</p>
          <AnswerView q={q} value={response.answers[q.id]} />
          <button type="button" className="ak-share-mini" onClick={() => shareAnswer(q, response, response.answers[q.id])} aria-label={tr('Share as a card')}><Share2 size={13} /></button>
        </div>)}</div>
      </article>)}</div>}
    <LinkDialog form={linkOpen ? form : null} onClose={() => setLinkOpen(false)} />
  </div>;
}

function AnswerView({ q, value }: { q: AskQuestion; value: AskAnswer }) {
  if (Array.isArray(value)) return q.type === 'multi' ? <div className="ak-chips">{value.map((v) => <span key={v} className="ak-chip is-on is-sm">{v}</span>)}</div> : <ol className="ak-ol">{value.map((v, i) => <li key={i}>{v}</li>)}</ol>;
  if (typeof value === 'number') return <p className="text-sm"><b className="text-lg">{value}</b>/10 {q.low && q.high && <span className="muted">({q.low} → {q.high})</span>}</p>;
  return <LongText text={String(value)} />;
}

function LongText({ text }: { text: string }) {
  const [all, setAll] = useState(false);
  const long = text.length > 700;
  return <div><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{long && !all ? `${text.slice(0, 700).trimEnd()}…` : text}</p>{long && <button type="button" className="ak-link mt-1" onClick={() => setAll((v) => !v)}>{all ? tr('Show less') : `${tr('Show all')} · ${text.trim().split(/\s+/).length} ${tr('words')}`}</button>}</div>;
}

function QuestionSummary({ q, responses, onShare }: { q: AskQuestion; responses: AskResponse[]; onShare: (q: AskQuestion, response: AskResponse, value: AskAnswer) => void }) {
  const answered = responses.filter((r) => r.answers[q.id] !== undefined);
  const body = useMemo(() => {
    if (q.type === 'scale') {
      const values = answered.map((r) => Number(r.answers[q.id])).filter((n) => n >= 1 && n <= 10);
      const avg = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
      const dist = Array.from({ length: 10 }, (_, i) => values.filter((v) => v === i + 1).length);
      const max = Math.max(1, ...dist);
      return <div>
        <div className="flex items-end gap-3"><p className="text-3xl font-bold tabular-nums">{values.length ? avg.toFixed(1) : '–'}<span className="text-sm font-normal muted">/10</span></p>
          {values.length > 0 && <button type="button" className="ak-share-mini !static" onClick={() => openShareCard({ kind: tr('What people say'), emoji: q.emoji || '📊', theme: 'ocean', title: tr(q.title), progress: avg * 10, progressLabel: `${avg.toFixed(1)}/10 ${tr('average')}${q.low && q.high ? ` · ${q.low} → ${q.high}` : ''}`, stats: [{ label: tr('People'), value: values.length }, { label: tr('Highest'), value: Math.max(...values) }] })}><Share2 size={13} /></button>}</div>
        <div className="ak-hist">{dist.map((n, i) => <div key={i} className="ak-hist-col" title={`${i + 1}: ${n}`}><i style={{ height: `${(n / max) * 100}%` }} /><span>{i + 1}</span></div>)}</div>
        {(q.low || q.high) && <div className="ak-scale-ends"><span>{q.low}</span><span>{q.high}</span></div>}
      </div>;
    }
    if (q.type === 'choice' || q.type === 'multi') {
      const tally = new Map<string, number>();
      answered.forEach((r) => { const v = r.answers[q.id]; (Array.isArray(v) ? v : [String(v)]).forEach((item) => tally.set(item, (tally.get(item) ?? 0) + 1)); });
      const rows = [...tally.entries()].sort((a, b) => b[1] - a[1]);
      return <div className="grid gap-1.5">
        {rows.map(([option, n]) => <div key={option} className="ak-bar"><span className="ak-bar-fill" style={{ width: `${(n / Math.max(1, answered.length)) * 100}%` }} /><span className="relative min-w-0 flex-1 truncate">{option}</span><b className="relative tabular-nums">{n}</b></div>)}
        {rows.length > 0 && <button type="button" className="ak-link mt-1" onClick={() => openShareCard({ kind: tr('What people say'), emoji: q.emoji || '📊', theme: 'aurora', title: tr(q.title), stats: rows.slice(0, 4).map(([option, n]) => ({ label: option, value: `${Math.round((n / answered.length) * 100)}%` })) })}><Share2 size={13} />{tr('Share result')}</button>}
      </div>;
    }
    const texts = answered.flatMap((r) => { const v = r.answers[q.id]; return Array.isArray(v) ? v : [String(v)]; });
    const top = words(texts);
    return <div>
      {top.length > 2 && <div className="ak-words">{top.map(([w, n]) => <span key={w} style={{ fontSize: `${Math.min(1.25, .78 + n * .1)}rem` }}>{w}{n > 1 && <sup>{n}</sup>}</span>)}</div>}
      <div className="grid gap-2">{answered.map((r) => <div key={r.id} className="ak-ans">
        <AnswerView q={q} value={r.answers[q.id]} />
        <p className="mt-1 text-[11px] muted">— {who(r)}</p>
        <button type="button" className="ak-share-mini" onClick={() => onShare(q, r, r.answers[q.id])} aria-label={tr('Share as a card')}><Share2 size={13} /></button>
      </div>)}</div>
      {q.type === 'list' && texts.length > 0 && <button type="button" className="ak-link mt-2" onClick={() => openShareCard({ kind: tr('What people say'), emoji: q.emoji || '🌟', theme: 'midnight', title: tr(q.title), subtitle: `${answered.length} ${tr(answered.length === 1 ? 'person answered' : 'people answered')}`, items: texts.slice(0, 10).map((text) => ({ text, done: true })) })}><MessageSquareQuote size={13} />{tr('Share all as one card')}</button>}
    </div>;
  }, [q, answered, onShare]);
  return <section className="card ak-sum">
    <header className="mb-2 flex items-center gap-2"><span className="text-lg">{q.emoji || '💬'}</span><h3 className="min-w-0 flex-1 text-sm font-semibold">{q.title}</h3><span className="ak-pill">{answered.length}</span></header>
    {answered.length ? body : <p className="text-sm muted">{tr('No answers to this question yet.')}</p>}
  </section>;
}
