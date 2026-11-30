import { useState } from 'react';
import { Gamepad2, Play, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { translate as tr } from '../lib/locales';
import './TetrisCard.css';

/**
 * Small transparent card at the end of the homepage (mobile web only).
 * Tapping it opens the Tetris play page in the same tab. The game itself
 * is FAHAD's original file (public/tetris.html), never adapted or changed.
 */
export default function TetrisCard() {
  const [best] = useState(() => {
    try { return Number(localStorage.getItem('lifeos-tetris-best') || 0); } catch { return 0; }
  });

  return (
    <Link to="/tetris" className="tetris-mini-card" aria-label={tr('Play Tetris')}>
      <span className="tetris-mini-icon"><Gamepad2 size={22} /></span>
      <span className="tetris-mini-copy">
        <h3>Tetris</h3>
        <p>{tr('Take a break, play a round.')}</p>
      </span>
      {best > 0 && (
        <span className="tetris-mini-best"><Trophy size={13} /> {best}</span>
      )}
      <span className="tetris-mini-play"><Play size={14} /> {tr('Play')}</span>
    </Link>
  );
}
