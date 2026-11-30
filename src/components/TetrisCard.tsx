import { useState } from 'react';
import { Gamepad2, Play, Trophy } from 'lucide-react';
import { translate as tr } from '../lib/locales';
import './TetrisCard.css';

/**
 * Small transparent card at the end of the homepage.
 * Tapping it opens FAHAD's original Tetris file (public/tetris.html) as-is,
 * in a new tab. The game itself is never adapted or changed.
 */
export default function TetrisCard() {
  const [best] = useState(() => {
    try { return Number(localStorage.getItem('lifeos-tetris-best') || 0); } catch { return 0; }
  });

  const gameUrl = `${import.meta.env.BASE_URL}tetris.html`;

  return (
    <a href={gameUrl} target="_blank" rel="noreferrer" className="tetris-mini-card" aria-label={tr('Play Tetris')}>
      <span className="tetris-mini-icon"><Gamepad2 size={22} /></span>
      <span className="tetris-mini-copy">
        <h3>Tetris</h3>
        <p>{tr('Take a break, play a round.')}</p>
      </span>
      {best > 0 && (
        <span className="tetris-mini-best"><Trophy size={13} /> {best}</span>
      )}
      <span className="tetris-mini-play"><Play size={14} /> {tr('Play')}</span>
    </a>
  );
}
