import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { translate as tr } from '../lib/locales';

/**
 * Full-view Tetris screen. The game itself is FAHAD's original file
 * (public/tetris.html) shown as-is inside an iframe, never edited.
 * The back bar above it belongs to this page, not to the game file,
 * so the game keeps its own layout and controls untouched.
 */
export default function Tetris() {
  const gameUrl = `${import.meta.env.BASE_URL}tetris.html`;
  const frameRef = useRef<HTMLIFrameElement>(null);

  // The game file is left untouched; this page only reads its on-screen score
  // (to remember a best score for the Home card) and presses its own Pause
  // button when you switch apps, so a round is never lost in the background.
  useEffect(() => {
    const doc = () => { try { return frameRef.current?.contentDocument ?? null; } catch { return null; } };
    const saveBest = () => {
      const d = doc(); if (!d) return;
      const score = Math.max(Number(d.getElementById('scoreMobile')?.textContent || 0), Number(d.getElementById('scoreDisplay')?.textContent || 0), Number(d.getElementById('goScore')?.textContent || 0));
      try { if (score > Number(localStorage.getItem('lifeos-tetris-best') || 0)) localStorage.setItem('lifeos-tetris-best', String(score)); } catch { /* storage unavailable */ }
    };
    const pauseIfPlaying = () => {
      saveBest();
      const button = doc()?.getElementById('mobilePauseBtn') as HTMLButtonElement | null;
      if (button && button.style.display !== 'none' && button.textContent?.trim() === 'Pause') button.click();
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') pauseIfPlaying(); };
    const timer = window.setInterval(saveBest, 2000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pauseIfPlaying);
    return () => { saveBest(); window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', pauseIfPlaying); };
  }, []);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#07070f]">
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(0.6rem,env(safe-area-inset-top))] text-white">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-bold text-white no-underline"
        >
          <ArrowLeft size={16} /> {tr('Home')}
        </Link>
        <span className="text-sm font-extrabold tracking-[0.14em] opacity-85">TETRIS</span>
      </div>
      <iframe
        ref={frameRef}
        src={gameUrl}
        title="Tetris"
        allow="autoplay"
        className="block min-h-0 w-full flex-1 border-0"
      />
    </div>
  );
}
