import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Globe2, Lock, Moon, Save } from 'lucide-react';
import './DailyWrapUp.css';
import { Link } from 'react-router-dom';
import { translate } from '../lib/locales';
import { useStore } from '../lib/store';
import { fmtDate, today } from '../lib/utils';

interface DailyWrapUpProps {
  compact?: boolean;
}

const STARTERS = ['Today, I spent time on…', 'A moment I want to remember…', 'I learned…', 'Tomorrow I want to…'];

export function DailyWrapUp({ compact = false }: DailyWrapUpProps) {
  const journal = useStore((state) => state.journal);
  const settings = useStore((state) => state.settings);
  const saveEntry = useStore((state) => state.saveEntry);
  const date = today();
  const entryId = `daily-wrap-up-${date}`;
  const entry = useMemo(() => journal.find((item) => item.id === entryId), [journal, entryId]);
  const [draft, setDraft] = useState(entry?.content ?? '');
  const [savedMessage, setSavedMessage] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const savedContent = entry?.content ?? '';
  const isPublic = entry?.visibility === 'public';
  const isDirty = draft !== savedContent;
  const isEmpty = !draft.trim();

  // Reflect updates to this journal record, including persisted data hydrated after mount.
  useEffect(() => {
    if (draft !== savedContent) {
      setDraft(savedContent);
      setSavedMessage(false);
    }
  }, [entryId, savedContent]);

  const appendStarter = (phrase: string) => {
    setDraft((current) => `${current}${current && !current.endsWith('\n') ? '\n' : ''}${phrase} `);
    setSavedMessage(false);
  };

  const save = () => {
    const content = draft.trim();
    if (!content || !isDirty) return;
    const now = new Date().toISOString();
    saveEntry({
      id: entryId,
      date,
      title: `${translate('End-of-day reflection')} — ${fmtDate(date, settings.language)}`,
      content,
      visibility: 'private',
      mood: entry?.mood ?? 3,
      tags: entry?.tags ?? [],
      createdAt: entry?.createdAt ?? now,
      updatedAt: now,
    });
    setDraft(content);
    setSavedMessage(true);
  };

  // Grow the box with the text instead of a fixed tall area.
  useEffect(() => {
    const box = textareaRef.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, 320)}px`;
  }, [draft]);

  const insertStarter = (phrase: string) => {
    appendStarter(translate(phrase));
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    });
  };

  return (
    <section className={compact ? 'dw dw-compact' : 'dw card'} aria-labelledby="daily-wrap-up-heading">
      <header className="dw-head">
        <span className="dw-icon" aria-hidden="true"><Moon size={15} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="daily-wrap-up-heading" className="dw-title">{translate('Evening reflection')}</h2>
          <p className="dw-meta">{fmtDate(date, settings.language)} · {isPublic ? <Globe2 size={11} aria-hidden="true" /> : <Lock size={11} aria-hidden="true" />}{translate(isPublic ? 'Public' : 'Private')}</p>
        </div>
        <Link to="/journal" className="dw-link" aria-label={translate('Open personal diary')} title={translate('Open personal diary')}><BookOpen size={16} /></Link>
      </header>
      <textarea
        id="daily-wrap-up-content"
        ref={textareaRef}
        className="dw-input"
        rows={2}
        aria-label={translate('What did you do today?')}
        placeholder={translate('How did today go? A few lines is enough…')}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setSavedMessage(false); }}
      />
      <div className="dw-foot">
        <div className="dw-starters" aria-label={translate('Sentence starters')}>
          {STARTERS.map((phrase) => <button key={phrase} type="button" className="dw-chip" onClick={() => insertStarter(phrase)}>{translate(phrase)}</button>)}
        </div>
        {savedMessage && !isDirty
          ? <span className="dw-saved" role="status"><Check size={14} />{translate('Saved')}</span>
          : <button type="button" className="dw-save" onClick={save} disabled={isEmpty || !isDirty}><Save size={14} aria-hidden="true" />{translate('Save')}</button>}
      </div>
    </section>
  );
}

export default DailyWrapUp;
