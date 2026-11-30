import { lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { translate as tr } from '../lib/locales';

const TetrisGame = lazy(() => import('../components/TetrisGame'));

/** Full-view Tetris play screen, outside the app chrome (see Layout). */
export default function Tetris() {
  return (
    <div className="tetris-page">
      <div className="tetris-page-bar">
        <Link to="/" aria-label={tr('Back to home')}><ArrowLeft size={16} /> {tr('Home')}</Link>
        <span>TETRIS</span>
      </div>
      <div className="tetris-page-game">
        <Suspense fallback={<div className="h-full animate-pulse rounded-[1.35rem] bg-white/[.04]" />}>
          <TetrisGame full />
        </Suspense>
      </div>
    </div>
  );
}
