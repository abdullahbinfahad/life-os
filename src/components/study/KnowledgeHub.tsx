import { useMemo, useRef, useState } from 'react';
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
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);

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
  };

  const stepSubject = (dir: 1 | -1) => {
    const idx = SUBJECTS.findIndex((s) => s.id === subjectId);
    const next = SUBJECTS[(idx + dir + SUBJECTS.length) % SUBJECTS.length];
    setSlideDir(dir === 1 ? 'left' : 'right');
    pickSubject(next.id);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.knowledge-subjects, input, textarea, select')) { touchStart.current = null; return; }
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Date.now() - start.t < 700 && Math.abs(dx) > 70 && Math.abs(dy) < Math.abs(dx) * 0.6) {
      stepSubject(dx < 0 ? 1 : -1);
    }
  };

  const toggleReveal = (i: number) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };

  const nextQuiz = () => {
    setQuizIndex(Math.floor(Math.random() * subject.questions.length));
    setQuizRevealed(false);
  };

  const markQuiz = (right: boolean) => {
    setQuizScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
    nextQuiz();
  };

  return (
    <div className={`knowledge ${slideDir ? `slide-${slideDir}` : ''}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="anatomy-intro">
        <div>
          <h2>Knowledge</h2>
          <p>Pick a subject and enjoy. A surprise subject and shuffled questions greet you every visit. Guess first, then reveal the answer.</p>
        </div>
      </div>

      <div className="knowledge-subject-bar">
        <button type="button" className="knowledge-arrow" aria-label="Previous subject" onClick={() => stepSubject(-1)}>&#8249;</button>
      <div className="knowledge-subjects" role="tablist" aria-label="Subjects">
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
      <p className="knowledge-swipe-hint">Swipe left or right anywhere to change subject</p>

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
          <div>
            <button type="button" className="knowledge-quiz-tap" aria-expanded={quizRevealed}
              onClick={() => setQuizRevealed((v) => !v)}>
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
          </div>
        )}
      </section>

      <div className="knowledge-toolbar">
        <input
          type="search" value={query} placeholder={`Search ${subject.name} questions`}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
          aria-label="Search questions"
        />
        <button className="knowledge-btn secondary" onClick={() => { setShuffleSeed(Math.random()); setShown(PAGE); setRevealed(new Set()); }}>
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
            <li key={i} className={`knowledge-item ${open ? 'open' : ''}`} style={{ animationDelay: `${Math.min(pos, 11) * 45}ms` }}>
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
    </div>
  );
}
