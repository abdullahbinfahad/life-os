import { useEffect, useMemo, useRef, useState } from 'react';
import './KnowledgeHub.css';
import { QUESTIONS as generalKnowledge } from '../../data/knowledge/general-knowledge';
import { QUESTIONS as generalKnowledgeMore } from '../../data/knowledge/general-knowledge-more';
import { QUESTIONS as generalKnowledgeHard } from '../../data/knowledge/general-knowledge-hard';
import { QUESTIONS as science } from '../../data/knowledge/science';
import { QUESTIONS as scienceMore } from '../../data/knowledge/science-more';
import { QUESTIONS as scienceHard } from '../../data/knowledge/science-hard';
import { QUESTIONS as history } from '../../data/knowledge/history';
import { QUESTIONS as historyMore } from '../../data/knowledge/history-more';
import { QUESTIONS as historyHard } from '../../data/knowledge/history-hard';
import { QUESTIONS as geography } from '../../data/knowledge/geography';
import { QUESTIONS as geographyMore } from '../../data/knowledge/geography-more';
import { QUESTIONS as geographyHard } from '../../data/knowledge/geography-hard';
import { QUESTIONS as mathematics } from '../../data/knowledge/mathematics';
import { QUESTIONS as mathematicsMore } from '../../data/knowledge/mathematics-more';
import { QUESTIONS as mathematicsHard } from '../../data/knowledge/mathematics-hard';
import { QUESTIONS as english } from '../../data/knowledge/english';
import { QUESTIONS as englishMore } from '../../data/knowledge/english-more';
import { QUESTIONS as englishHard } from '../../data/knowledge/english-hard';
import { QUESTIONS as computerScience } from '../../data/knowledge/computer-science';
import { QUESTIONS as computerScienceMore } from '../../data/knowledge/computer-science-more';
import { QUESTIONS as computerScienceHard } from '../../data/knowledge/computer-science-hard';
import { QUESTIONS as biology } from '../../data/knowledge/biology';
import { QUESTIONS as biologyMore } from '../../data/knowledge/biology-more';
import { QUESTIONS as biologyHard } from '../../data/knowledge/biology-hard';
import { QUESTIONS as physics } from '../../data/knowledge/physics';
import { QUESTIONS as physicsMore } from '../../data/knowledge/physics-more';
import { QUESTIONS as physicsHard } from '../../data/knowledge/physics-hard';
import { QUESTIONS as chemistry } from '../../data/knowledge/chemistry';
import { QUESTIONS as chemistryMore } from '../../data/knowledge/chemistry-more';
import { QUESTIONS as chemistryHard } from '../../data/knowledge/chemistry-hard';

interface Subject {
  id: string;
  name: string;
  icon: string;
  details: string;
  topics: string[];
  questions: Array<[string, string]>;
}

const SUBJECTS: Subject[] = [
  {
    id: 'general-knowledge', name: 'General Knowledge', icon: 'GK',
    details: 'The facts every educated person is expected to know: world organisations, inventions, famous books and people, awards, sports and everyday science. Best used daily, 20 questions at a time, until recall is instant.',
    topics: ['World organisations', 'Inventions', 'Books and authors', 'Awards', 'Sports', 'Famous people'],
    questions: [...generalKnowledge, ...generalKnowledgeMore, ...generalKnowledgeHard],
  },
  {
    id: 'science', name: 'Science', icon: 'Sc',
    details: 'General science across physics, chemistry, biology, earth and space. The foundation under every engineering subject: units, energy, matter, life and the universe, explained through questions.',
    topics: ['Energy and matter', 'Earth and space', 'Life science', 'Everyday science'],
    questions: [...science, ...scienceMore, ...scienceHard],
  },
  {
    id: 'history', name: 'History', icon: 'Hi',
    details: 'World history with Bangladesh and China included: ancient civilisations, empires, wars, independence movements and the events that shaped the modern world. Dates matter here, learn them in chains, not alone.',
    topics: ['Ancient world', 'Empires', 'World wars', 'Bangladesh', 'China', 'Modern era'],
    questions: [...history, ...historyMore, ...historyHard],
  },
  {
    id: 'geography', name: 'Geography', icon: 'Ge',
    details: 'Capitals, rivers, mountains, oceans, deserts and countries. Geography is memory plus map sense: always picture where the place is while you answer.',
    topics: ['Capitals', 'Rivers and mountains', 'Oceans', 'Countries', 'Physical geography'],
    questions: [...geography, ...geographyMore, ...geographyHard],
  },
  {
    id: 'mathematics', name: 'Mathematics', icon: 'Ma',
    details: 'Concepts, formulas and worked problems from school level to early undergraduate: arithmetic, algebra, geometry, trigonometry, calculus and linear algebra basics. Solve before you reveal the answer.',
    topics: ['Arithmetic', 'Algebra', 'Geometry', 'Trigonometry', 'Calculus', 'Linear algebra'],
    questions: [...mathematics, ...mathematicsMore, ...mathematicsHard],
  },
  {
    id: 'english', name: 'English', icon: 'En',
    details: 'Grammar, vocabulary, synonyms and antonyms, idioms and sentence correction. The English that exams, interviews and professional writing actually test.',
    topics: ['Grammar', 'Vocabulary', 'Synonyms and antonyms', 'Idioms', 'Sentence correction'],
    questions: [...english, ...englishMore, ...englishHard],
  },
  {
    id: 'computer-science', name: 'Computer Science', icon: 'CS',
    details: 'Programming, data structures, operating systems, networks, databases and AI basics. Core concepts every software and automation engineer must be able to explain without notes.',
    topics: ['Programming', 'Data structures', 'Operating systems', 'Networks', 'Databases', 'AI basics'],
    questions: [...computerScience, ...computerScienceMore, ...computerScienceHard],
  },
  {
    id: 'biology', name: 'Biology', icon: 'Bi',
    details: 'Cells, genetics, the human body, plants, animals, ecology and evolution. Pairs naturally with the Anatomy section: structure there, living processes here.',
    topics: ['Cells', 'Genetics', 'Human body', 'Plants and animals', 'Ecology', 'Evolution'],
    questions: [...biology, ...biologyMore, ...biologyHard],
  },
  {
    id: 'physics', name: 'Physics', icon: 'Ph',
    details: 'Mechanics, electricity, optics, waves, thermodynamics and modern physics, with units, formulas and numeric problems. Direct support for Circuit Analysis, Analog Circuits and College Physics.',
    topics: ['Mechanics', 'Electricity', 'Optics', 'Waves', 'Thermodynamics', 'Modern physics'],
    questions: [...physics, ...physicsMore, ...physicsHard],
  },
  {
    id: 'chemistry', name: 'Chemistry', icon: 'Ch',
    details: 'Elements and the periodic table, bonding, acids and bases, reactions and organic basics. Learn element symbols and common compounds until they are automatic.',
    topics: ['Periodic table', 'Bonding', 'Acids and bases', 'Reactions', 'Organic basics'],
    questions: [...chemistry, ...chemistryMore, ...chemistryHard],
  },
];

const PAGE = 20;

export default function KnowledgeHub() {
  const [subjectId, setSubjectId] = useState(() => SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)].id);
  const [shuffleSeed, setShuffleSeed] = useState(() => Math.random());
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [quizIndex, setQuizIndex] = useState<number | null>(() => Math.floor(Math.random() * 200));
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [quizScore, setQuizScore] = useState({ right: 0, total: 0 });
  const [slideDir, setSlideDir] = useState<'left' | 'right' | ''>('');
  const [focusPos, setFocusPos] = useState<number | null>(null);
  const [focusKey, setFocusKey] = useState(0);
  const [qDir, setQDir] = useState<'left' | 'right' | ''>('');
  const [drag, setDrag] = useState<{ zone: string; pos: number; dx: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number; t: number; zone: string; pos: number } | null>(null);
  const suppressClickUntil = useRef(0);
  const cardRefs = useRef(new Map<number, HTMLLIElement>());
  const quizHistory = useRef<number[]>([]);
  const subjectsRef = useRef<HTMLDivElement>(null);

  const subject = SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order = subject.questions.map((qa, i) => ({ qa, i }));
    // Random first page every visit: shuffle question order on mount and on demand.
    let seed = shuffleSeed;
    for (let k = order.length - 1; k > 0; k--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = Math.floor((seed / 233280) * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    return order.filter(({ qa }) => !q || qa[0].toLowerCase().includes(q) || qa[1].toLowerCase().includes(q));
  }, [subject, query, shuffleSeed]);

  const pickSubject = (id: string) => {
    setSubjectId(id);
    setQuery('');
    setShown(PAGE);
    setRevealed(new Set());
    setShowAll(false);
    setQuizIndex(null);
    setFocusPos(null);
    quizHistory.current = [];
  };

  // Comfortable question reading: swipe/arrows move through the shuffled list.
  const focusQuestion = (pos: number, dir: 1 | -1) => {
    if (!filtered.length) return;
    const target = ((pos % filtered.length) + filtered.length) % filtered.length;
    if (target >= shown) setShown(Math.ceil((target + 1) / PAGE) * PAGE);
    setQDir(dir === 1 ? 'left' : 'right');
    setFocusPos(target);
    setFocusKey((k) => k + 1);
  };

  const stepQuestion = (dir: 1 | -1, fromPos?: number) => {
    const basePos = fromPos ?? focusPos ?? (dir === 1 ? -1 : 0);
    focusQuestion(basePos + dir, dir);
  };

  useEffect(() => {
    if (focusPos === null || focusKey === 0) return;
    const el = cardRefs.current.get(focusPos);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raf = requestAnimationFrame(() => {
      el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [focusPos, focusKey, shown]);

  useEffect(() => {
    const bar = subjectsRef.current;
    const active = bar?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!bar || !active) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const left = bar.scrollLeft + (active.getBoundingClientRect().left - bar.getBoundingClientRect().left) - (bar.clientWidth - active.clientWidth) / 2;
    bar.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  }, [subjectId]);

  const stepSubject = (dir: 1 | -1) => {
    const idx = SUBJECTS.findIndex((s) => s.id === subjectId);
    const next = SUBJECTS[(idx + dir + SUBJECTS.length) % SUBJECTS.length];
    setSlideDir(dir === 1 ? 'left' : 'right');
    pickSubject(next.id);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.knowledge-subjects, .knowledge-qnav, input, textarea, select')) { touchStart.current = null; return; }
    const item = target.closest('.knowledge-item') as HTMLElement | null;
    const zone = item ? 'question'
      : target.closest('.knowledge-quiz') ? 'quiz'
      : target.closest('.knowledge-details') ? 'subject'
      : '';
    if (!zone) { touchStart.current = null; return; }
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY, t: Date.now(), zone, pos: item ? Number(item.dataset.pos ?? 0) : 0 };
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const start = touchStart.current;
    if (!start || start.zone === 'subject') return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 12 && Math.abs(dy) < Math.abs(dx) * 0.7) {
      setDrag({ zone: start.zone, pos: start.pos, dx: Math.max(-110, Math.min(110, dx)) });
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    setDrag(null);
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Date.now() - start.t >= 800 || Math.abs(dx) <= 55 || Math.abs(dy) >= Math.abs(dx) * 0.6) return;
    suppressClickUntil.current = Date.now() + 400;
    const dir = dx < 0 ? 1 : -1;
    if (start.zone === 'question') stepQuestion(dir as 1 | -1, start.pos);
    else if (start.zone === 'quiz') stepQuiz(dir as 1 | -1);
    else stepSubject(dir as 1 | -1);
  };

  const toggleReveal = (i: number) => {
    if (Date.now() < suppressClickUntil.current) return;
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };

  const nextQuiz = () => {
    if (quizIndex !== null) quizHistory.current.push(quizIndex);
    setQuizIndex(Math.floor(Math.random() * subject.questions.length));
    setQuizRevealed(false);
  };

  const stepQuiz = (dir: 1 | -1) => {
    if (dir === 1) { nextQuiz(); return; }
    const prev = quizHistory.current.pop();
    if (prev !== undefined) { setQuizIndex(prev); setQuizRevealed(false); }
    else nextQuiz();
  };

  const markQuiz = (right: boolean) => {
    setQuizScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
    nextQuiz();
  };

  return (
    <div className={`knowledge ${slideDir ? `slide-${slideDir}` : ''}`} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <div className="knowledge-subject-bar">
        <button type="button" className="knowledge-arrow" aria-label="Previous subject" onClick={() => stepSubject(-1)}>&#8249;</button>
      <div className="knowledge-subjects" role="tablist" aria-label="Subjects" ref={subjectsRef}>
        {SUBJECTS.map((s) => (
          <button key={s.id} role="tab" aria-selected={s.id === subjectId}
            className={`knowledge-subject ${s.id === subjectId ? 'active' : ''}`}
            onClick={() => pickSubject(s.id)}>
            <span className="knowledge-icon">{s.icon}</span>
            <span className="knowledge-subject-name">{s.name}</span>
          </button>
        ))}
      </div>
        <button type="button" className="knowledge-arrow" aria-label="Next subject" onClick={() => stepSubject(1)}>&#8250;</button>
      </div>
      <p className="knowledge-swipe-hint">Swipe questions &#8249; &#8250; &middot; swipe subject card to change</p>

      <section className="knowledge-details knowledge-swap" key={`details-${subjectId}`}>
        <h3>{subject.name}</h3>
        <p>{subject.details}</p>
        <div className="knowledge-topics">
          {subject.topics.map((t) => <span key={t}>{t}</span>)}
        </div>
      </section>

      <section className="knowledge-quiz knowledge-swap" key={`quiz-${subjectId}`}>
        <div className="knowledge-quiz-head">
          <h3>Enjoy a random question</h3>
          <span>Just enjoy, no pressure</span>
        </div>
        {quizIndex === null ? (
          <button className="knowledge-btn" onClick={nextQuiz}>Give me a question</button>
        ) : (
          <div className="knowledge-quiz-body"
            style={drag?.zone === 'quiz' ? { transform: `translateX(${drag.dx * 0.55}px)`, transition: 'none' } : undefined}>
            <button type="button" className="knowledge-quiz-tap" aria-expanded={quizRevealed}
              onClick={() => { if (Date.now() < suppressClickUntil.current) return; setQuizRevealed((v) => !v); }}>
              <span className="knowledge-quiz-q">{subject.questions[quizIndex][0]}</span>
              <span className={`knowledge-chevron ${quizRevealed ? 'open' : ''}`} aria-hidden="true" />
            </button>
            {quizRevealed && (
              <>
                <p className="knowledge-answer knowledge-reveal">{subject.questions[quizIndex][1]}</p>
                <div className="knowledge-controls">
                  <button className="knowledge-btn" onClick={() => markQuiz(true)}>Next question</button>
                </div>
              </>
            )}
            <div className="knowledge-quiz-nav">
              <button type="button" className="knowledge-arrow" aria-label="Previous question" onClick={() => stepQuiz(-1)}>&#8249;</button>
              <button type="button" className="knowledge-arrow" aria-label="Next question" onClick={() => stepQuiz(1)}>&#8250;</button>
            </div>
          </div>
        )}
      </section>

      <div className="knowledge-toolbar">
        <input
          type="search" value={query} placeholder={`Search ${subject.name} questions`}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); setFocusPos(null); }}
          aria-label="Search questions"
        />
        <button className="knowledge-btn secondary" onClick={() => { setShuffleSeed(Math.random()); setShown(PAGE); setRevealed(new Set()); setFocusPos(null); }}>
          Shuffle questions
        </button>
        <button className="knowledge-btn secondary" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Hide all answers' : 'Show all answers'}
        </button>
      </div>

      <ol className="knowledge-list" key={`${subjectId}-${shuffleSeed}`}>
        {filtered.slice(0, shown).map(({ qa, i }, pos) => {
          const open = showAll || revealed.has(i);
          return (
            <li key={pos === focusPos ? `${i}-f${focusKey}` : i} data-pos={pos}
              ref={(el) => { if (el) cardRefs.current.set(pos, el); else cardRefs.current.delete(pos); }}
              className={`knowledge-item ${open ? 'open' : ''} ${pos === focusPos ? `focused qslide-${qDir}` : ''}`}
              style={{
                animationDelay: pos === focusPos ? '0ms' : `${Math.min(pos, 11) * 45}ms`,
                ...(drag?.zone === 'question' && drag.pos === pos
                  ? { transform: `translateX(${drag.dx * 0.55}px)`, transition: 'none', animation: 'none' }
                  : {}),
              }}>
              <button className="knowledge-q" onClick={() => toggleReveal(i)} aria-expanded={open}>
                <span>{qa[0]}</span>
                <span className={`knowledge-chevron ${open ? 'open' : ''}`} aria-hidden="true" />
              </button>
              {open && <p className="knowledge-answer knowledge-reveal">{qa[1]}</p>}
            </li>
          );
        })}
      </ol>

      {shown < filtered.length && (
        <button className="knowledge-btn" onClick={() => setShown((v) => v + PAGE)}>
          Show more
        </button>
      )}

      <div className="knowledge-qnav" aria-label="Question navigation">
        <button type="button" aria-label="Previous question" onClick={() => stepQuestion(-1)}>&#8249;</button>
        <span>Question</span>
        <button type="button" aria-label="Next question" onClick={() => stepQuestion(1)}>&#8250;</button>
      </div>
    </div>
  );
}
