import { useState } from 'react';
import { Gamepad2, Play, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { translate as tr } from '../lib/locales';
import './TetrisGame.css';

/** Small frosted card at the end of the homepage. Tapping it opens the full Tetris page. */
export default function TetrisCard() {
  const [best] = useState(() => {
    try { return Number(localStorage.getItem('lifeos-tetris-best') || 0); } catch { return 0; }
  });

  // Warm the game page code before the tap lands, so it opens instantly.
  const warm = () => { void import('../pages/Tetris').catch(() => undefined); };

  return (
    <Link
      to="/tetris"
      className="tetris-mini-card"
      onMouseEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
      aria-label={tr('Play Tetris')}
    >
      <div className="tetris-bg" aria-hidden="true">
        <span className="tetris-blob tetris-blob-a" />
        <span className="tetris-blob tetris-blob-b" />
        <span className="tetris-fall tetris-fall-1">■</span>
        <span className="tetris-fall tetris-fall-2">■</span>
        <span className="tetris-fall tetris-fall-3">■</span>
        <span className="tetris-fall tetris-fall-4">■</span>
        <span className="tetris-fall tetris-fall-5">■</span>
      </div>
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
