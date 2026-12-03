import { Check, Lock, Send, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AskInput, isAnswered } from '../components/AskInputs';
import { cleanAnswers, getPublicForm, RELATIONS, submitResponse, type AskAnswer, type PublicAskForm } from '../lib/ask';
import { cx } from '../lib/utils';
import './Ask.css';

/** The page a friend opens from the shared link. No account needed. */
export default function AskPublic() {
  const { id = '' } = useParams();
  const [form, setForm] = useState<PublicAskForm | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error' | 'sent'>('loading');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [answers, setAnswers] = useState<Record<string, AskAnswer | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [typing, setTyping] = useState(false);
  const draftKey = `lifeos-ask-draft:${id}`;

  useEffect(() => {
    let alive = true;
    getPublicForm(id).then((loaded) => {
      if (!alive) return;
      if (!loaded) { setState('missing'); return; }
      setForm({ ...loaded, questions: Array.isArray(loaded.questions) ? loaded.questions : [] });
      document.title = `${loaded.title} · ${loaded.owner_name?.trim() || 'Life OS'}`;
      try { const saved = JSON.parse(sessionStorage.getItem(draftKey) || 'null'); if (saved?.answers) { setAnswers(saved.answers); setName(saved.name ?? ''); setRelation(saved.relation ?? ''); } } catch { /* no draft */ }
      setState('ready');
    }).catch((reason: Error) => { if (alive) { setError(reason.message); setState('error'); } });
    return () => { alive = false; };
  }, [id, draftKey]);

  // Keep a draft for this browser tab, so a reload never loses what was written.
  useEffect(() => { if (state === 'ready') try { sessionStorage.setItem(draftKey, JSON.stringify({ answers, name, relation })); } catch { /* storage blocked */ } }, [answers, name, relation, state, draftKey]);

  const questions = useMemo(() => form?.questions ?? [], [form]);
  const answered = questions.filter((question) => isAnswered(answers[question.id])).length;
  const missingRequired = questions.filter((question) => question.required && !isAnswered(answers[question.id]));
  const needName = form?.name_mode === 'required' && !name.trim();

  const submit = async () => {
    if (!form) return;
    setTried(true);
    if (missingRequired.length || needName) {
      document.getElementById(needName ? 'ak-name' : `ak-q-${missingRequired[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const clean = cleanAnswers(questions, answers);
    if (!Object.keys(clean).length) { setError('Please answer at least one question.'); return; }
    setBusy(true); setError('');
    try {
      await submitResponse(form.id, form.name_mode === 'anonymous' ? '' : name.trim(), relation, clean);
      try { sessionStorage.removeItem(draftKey); } catch { /* ignore */ }
      setState('sent');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  };

  const appLink = `${window.location.origin}${window.location.pathname}#/ask`;

  if (state === 'loading') return <main className="ak-page"><div className="ak-shell"><div className="ak-card ak-skel" /></div></main>;
  if (state === 'missing' || state === 'error') return <main className="ak-page"><div className="ak-shell"><section className="ak-card ak-center">
    <p className="text-4xl">🔒</p><h1 className="ak-h1">{state === 'missing' ? 'This form is closed' : 'Could not open this form'}</h1>
    <p className="ak-muted">{state === 'missing' ? 'The link may be old, or its owner stopped collecting answers.' : error}</p>
  </section></div></main>;
  if (state === 'sent') return <main className="ak-page"><div className="ak-shell"><section className="ak-card ak-center ak-thanks">
    <div className="ak-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</div>
    <span className="ak-done-badge"><Check size={34} strokeWidth={3} /></span>
    <h1 className="ak-h1">Thank you!</h1>
    <p className="ak-muted">Your answers were sent.{form?.name_mode !== 'required' && !name.trim() ? ' You stayed anonymous.' : ''}</p>
    <a className="ak-btn mt-6" href={appLink}><Sparkles size={17} />Make your own</a>
  </section></div></main>;

  const minutes = Math.max(1, Math.round(questions.reduce((sum, q) => sum + (q.type === 'text' ? 1.2 : q.type === 'list' ? 1 : 0.3), 0)));
  return <main className={cx('ak-page', typing && 'is-typing')} onFocus={(event) => { if ((event.target as HTMLElement).matches('textarea, input')) setTyping(true); }} onBlur={() => setTyping(false)}>
    <div className="ak-progress" aria-hidden="true"><i style={{ width: `${questions.length ? Math.round((answered / questions.length) * 100) : 0}%` }} /></div>
    <div className="ak-shell">
      <header className="ak-card ak-hero">
        <div className="ak-art" aria-hidden="true">
          <span className="ak-art-ring ak-anim" />
          <span className="ak-art-ring is-2 ak-anim" />
          <span className="ak-art-core ak-anim">💬</span>
          <span className="ak-art-bubble is-1 ak-anim">💛</span>
          <span className="ak-art-bubble is-2 ak-anim">✨</span>
          <span className="ak-art-bubble is-3 ak-anim">🌟</span>
          <span className="ak-art-bubble is-4 ak-anim">🙂</span>
        </div>
        <h1 className="ak-h1 ak-rise">{form!.title || 'What do you think about me?'}</h1>
        {form!.intro && <p className="ak-intro ak-rise" style={{ animationDelay: '80ms' }}>{form!.intro}</p>}
        <p className="ak-meta-line ak-rise" style={{ animationDelay: '160ms' }}><Lock size={12} />Private · No account needed · ~{minutes} min</p>
      </header>

      {form!.name_mode !== 'anonymous' && <section id="ak-name" className={cx('ak-card', tried && needName && 'is-missing')}>
        <label className="ak-q-title"><span className="ak-q-num"><UserRound size={16} /></span><span className="min-w-0 flex-1">Your name</span>{form!.name_mode === 'required' ? <span className="ak-req">required</span> : <span className="ak-opt">optional</span>}</label>
        <input className="ak-input mt-3" maxLength={80} value={name} placeholder={form!.name_mode === 'required' ? 'Your name' : 'Optional'} onChange={(event) => setName(event.target.value)} />
        <p className="ak-q-sub mt-3">How do you know me?</p>
        <div className="ak-chips mt-2">{RELATIONS.map((item) => <button key={item} type="button" className={cx('ak-chip is-sm', relation === item && 'is-on')} onClick={() => setRelation(relation === item ? '' : item)}>{item}</button>)}</div>
      </section>}

      {questions.map((question, index) => <section key={question.id} id={`ak-q-${question.id}`} className={cx('ak-card ak-qcard', tried && question.required && !isAnswered(answers[question.id]) && 'is-missing', isAnswered(answers[question.id]) && 'is-done')}>
        <h2 className="ak-q-title"><span className="ak-q-num">{question.emoji || index + 1}</span><span className="min-w-0 flex-1">{question.title}</span>{isAnswered(answers[question.id]) ? <span className="ak-check"><Check size={12} strokeWidth={3} /></span> : question.required && <span className="ak-req">required</span>}</h2>
        <div className="mt-3.5"><AskInput question={question} value={answers[question.id]} onChange={(value) => setAnswers((current) => ({ ...current, [question.id]: value }))} /></div>
      </section>)}

      {error && <p className="ak-error" role="alert">{error}</p>}
      <button type="button" className="ak-btn ak-submit" disabled={busy || answered === 0} onClick={() => void submit()}><Send size={17} />{busy ? 'Sending…' : 'Send'}</button>
      <p className="ak-foot">Made with Life OS</p>
    </div>
    <div className="ak-sendbar">
      <div className="ak-sendbar-in">
        <div className="min-w-0 flex-1"><p className="ak-sendbar-count">{answered === 0 ? 'Answer what you like' : `${answered} answered`}</p><div className="ak-sendbar-track"><i style={{ width: `${questions.length ? (answered / questions.length) * 100 : 0}%` }} /></div></div>
        <button type="button" className="ak-btn" disabled={busy || answered === 0} onClick={() => void submit()}><Send size={17} />{busy ? 'Sending…' : 'Send'}</button>
      </div>
    </div>
  </main>;
}
