import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { cloudEnabled } from '../lib/supabase';
import { translate as tr } from '../lib/locales';
import '../pages/Ask.css';

/** Small card at the bottom of Diary that opens "Ask about yourself". */
export default function AskDiaryCard() {
  const { user } = useAuth();
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    if (!user || !cloudEnabled) return;
    let alive = true;
    void import('../lib/ask').then(({ responseCounts }) => responseCounts()).then((counts) => {
      if (!alive) return;
      let seen: Record<string, string> = {};
      try { seen = JSON.parse(localStorage.getItem('lifeos-ask-seen') || '{}'); } catch { /* ignore */ }
      setFresh(Object.entries(counts).filter(([id, row]) => row.latest && (!seen[id] || row.latest > seen[id])).length);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [user]);
  return <Link to="/ask" className="card ak-diary">
    <span className="ak-diary-icon" aria-hidden="true">🪞</span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{tr('Ask about yourself')}{fresh > 0 && <span className="ml-2 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{tr('New answers')}</span>}</span><span className="block text-xs muted">{tr('Send a link — friends tell you how they see you, named or anonymous.')}</span></span>
    <ChevronRight size={18} className="shrink-0 opacity-50" />
  </Link>;
}
