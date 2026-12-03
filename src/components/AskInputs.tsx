import { useEffect, useRef } from 'react';
import { LIMITS, type AskAnswer, type AskQuestion } from '../lib/ask';
import { cx } from '../lib/utils';

/** A text box that grows with what is written (long answers are welcome). */
function GrowArea({ value, onChange, placeholder, max, rows = 3, className }: { value: string; onChange: (value: string) => void; placeholder: string; max: number; rows?: number; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const box = ref.current; if (!box) return; box.style.height = 'auto'; const cap = Math.round(window.innerHeight * 0.6); box.style.height = `${Math.min(box.scrollHeight + 2, cap)}px`; box.style.overflowY = box.scrollHeight + 2 > cap ? 'auto' : 'hidden'; }, [value]);
  return <textarea ref={ref} rows={rows} className={cx('ak-input ak-area', className)} value={value} maxLength={max} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
}

const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** One question's answer field. `value` follows the AskAnswer shape for its type. */
export function AskInput({ question, value, onChange }: { question: AskQuestion; value: AskAnswer | undefined; onChange: (value: AskAnswer | undefined) => void }) {
  switch (question.type) {
    case 'list': {
      const count = Math.max(1, Math.min(10, question.count ?? 5));
      const list = Array.isArray(value) ? value : [];
      return <div className="ak-list">{Array.from({ length: count }, (_, index) => <div key={index} className={cx('ak-list-row', (list[index] ?? '').trim() && 'is-filled')}>
        <span className="ak-num">{index + 1}</span>
        <GrowArea rows={1} className="ak-line" max={LIMITS.line} value={list[index] ?? ''} placeholder={index === 0 ? 'Type here…' : ''} onChange={(text) => { const next = Array.from({ length: count }, (_, i) => list[i] ?? ''); next[index] = text; onChange(next); }} />
      </div>)}</div>;
    }
    case 'text': {
      const text = typeof value === 'string' ? value : '';
      return <div>
        <GrowArea rows={4} max={LIMITS.text} value={text} placeholder="Write freely — as long as you like…" onChange={(next) => onChange(next)} />
        <p className="ak-counter">{wordCount(text) ? `${wordCount(text)} words` : 'No limit on feelings — write as much as you want'}{text.length > LIMITS.text * 0.9 ? ` · ${LIMITS.text - text.length} characters left` : ''}</p>
      </div>;
    }
    case 'short':
      return <GrowArea rows={1} className="ak-line" max={LIMITS.short} value={typeof value === 'string' ? value : ''} placeholder="Your answer…" onChange={(text) => onChange(text)} />;
    case 'scale': {
      const current = typeof value === 'number' ? value : 0;
      return <div className="ak-scale">
        <div className="ak-scale-row" role="radiogroup" aria-label={question.title}>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((n) => <button key={n} type="button" role="radio" aria-checked={current === n} className={cx('ak-scale-btn', current === n && 'is-on', current > 0 && n <= current && 'is-fill')} onClick={() => onChange(current === n ? undefined : n)}>{n}</button>)}
        </div>
        {(question.low || question.high) && <div className="ak-scale-ends"><span>← {question.low}</span><span>{question.high} →</span></div>}
      </div>;
    }
    case 'choice':
    case 'multi': {
      const multi = question.type === 'multi';
      const picked = multi ? (Array.isArray(value) ? value : []) : (typeof value === 'string' ? [value] : []);
      return <div>
        {multi && <p className="ak-hint">Pick as many as fit</p>}
        <div className="ak-chips" role={multi ? 'group' : 'radiogroup'} aria-label={question.title}>
          {(question.options ?? []).map((option) => {
            const on = picked.includes(option);
            return <button key={option} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} className={cx('ak-chip', on && 'is-on')} onClick={() => {
              if (multi) onChange(on ? picked.filter((item) => item !== option) : [...picked, option]);
              else onChange(on ? undefined : option);
            }}>{option}</button>;
          })}
        </div>
      </div>;
    }
    default: return null;
  }
}

export const isAnswered = (value: AskAnswer | undefined) => Array.isArray(value) ? value.some((item) => String(item).trim()) : typeof value === 'number' ? value > 0 : typeof value === 'string' ? value.trim().length > 0 : false;
