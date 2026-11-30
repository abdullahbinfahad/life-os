import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Pause,
  Play,
  RotateCw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { translate as tr } from '../lib/locales';
import './TetrisGame.css';

const COLS = 10;
const ROWS = 20;

type Shape = { name: string; cells: [number, number][]; color: string };
const SHAPES: Shape[] = [
  { name: 'I', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#00e5ff' },
  { name: 'O', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#ffd700' },
  { name: 'T', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: '#b44dff' },
  { name: 'S', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], color: '#39ff14' },
  { name: 'Z', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], color: '#ff2d78' },
  { name: 'J', cells: [[0, 0], [1, 0], [1, 1], [1, 2]], color: '#0077ff' },
  { name: 'L', cells: [[0, 2], [1, 0], [1, 1], [1, 2]], color: '#ff8c00' },
];

type Piece = { cells: [number, number][]; color: string; name: string; row: number; col: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; r: number };
type Phase = 'idle' | 'running' | 'paused' | 'over';

const SCORE_MILESTONES = [1000, 5000, 10000, 20000, 30000, 40000, 50000, 75000, 100000];
const CONGRATS = [
  "ABDULLAH BIN FAHAD THINKS YOU'RE GREAT!",
  "ABDULLAH BIN FAHAD SAYS YOU'RE A GENIUS!",
  "ABDULLAH BIN FAHAD THINKS YOU'RE AMAZING!",
  "ABDULLAH BIN FAHAD CALLS YOU A LEGEND!",
  "ABDULLAH BIN FAHAD SAYS YOU'RE UNSTOPPABLE!",
  "ABDULLAH BIN FAHAD THINKS YOU'RE INCREDIBLE!",
  "ABDULLAH BIN FAHAD SAYS YOU'RE A MASTER!",
  "ABDULLAH BIN FAHAD THINKS YOU'RE PHENOMENAL!",
  "ABDULLAH BIN FAHAD SAYS YOU'RE THE BEST!",
  "ABDULLAH BIN FAHAD THINKS YOU'RE A PRODIGY!",
];

function randomPiece(): Piece {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  return { cells: s.cells.map((c) => [c[0], c[1]] as [number, number]), color: s.color, name: s.name, row: 0, col: Math.floor(COLS / 2) - 1 };
}

function rotateCells(piece: Piece): [number, number][] {
  if (piece.name === 'O') return piece.cells.map((c) => [c[0], c[1]] as [number, number]);
  const turned = piece.cells.map((c) => [c[1], -c[0]] as [number, number]);
  const minR = Math.min(...turned.map((c) => c[0]));
  const minC = Math.min(...turned.map((c) => c[1]));
  return turned.map((c) => [c[0] - minR, c[1] - minC] as [number, number]);
}

function emptyBoard(): (string | null)[][] {
  return Array.from({ length: ROWS }, () => Array<string | null>(COLS).fill(null));
}

export default function TetrisGame({ full = false }: { full?: boolean }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const boardWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nextRef = useRef<HTMLCanvasElement>(null);
  const nextMobileRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ score: 0, level: 1, lines: 0 });
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem('lifeos-tetris-best') || 0); } catch { return 0; }
  });
  const [phase, setPhase] = useState<Phase>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [wrap, setWrap] = useState({ w: 0, h: 0 });
  const [boardW, setBoardW] = useState(280);
  const [boardH, setBoardH] = useState(560);

  const g = useRef({
    board: emptyBoard(),
    current: null as Piece | null,
    next: null as Piece | null,
    score: 0,
    level: 1,
    lines: 0,
    running: false,
    paused: false,
    over: false,
    dropInterval: 800,
    lastDrop: 0,
    particles: [] as Particle[],
    lastMilestone: 0,
    lastCongrats: -1,
    toastTimer: 0,
  });
  const phaseRef = useRef<Phase>('idle');
  const mutedRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const toastTimeout = useRef<number | null>(null);

  phaseRef.current = phase;
  mutedRef.current = muted;

  const narrow = wrap.w > 0 && wrap.w < 640;

  // ---------- audio ----------
  const beep = (freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.06) => {
    if (mutedRef.current || !audioRef.current) return;
    try {
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* audio is best-effort */ }
  };
  const initAudio = () => {
    if (!audioRef.current) {
      try { audioRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); } catch { /* no audio */ }
    }
    if (audioRef.current?.state === 'suspended') void audioRef.current.resume();
  };

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimeout.current) window.clearTimeout(toastTimeout.current);
    toastTimeout.current = window.setTimeout(() => setToast(null), 2400);
  };

  const syncHud = () => {
    const s = g.current;
    setHud({ score: s.score, level: s.level, lines: s.lines });
  };

  // ---------- board geometry ----------
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setWrap((prev) => (Math.abs(prev.w - r.width) > 1 || Math.abs(prev.h - r.height) > 1 ? { w: r.width, h: r.height } : prev));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (wrap.w <= 0) return;
    if (!full) {
      const w = Math.max(220, Math.min(320, Math.floor(wrap.w)));
      setBoardW((prev) => (prev === w ? prev : w));
      setBoardH((prev) => (prev === w * 2 ? prev : w * 2));
      return;
    }
    if (wrap.w < 640) {
      // phone full view: board fills the whole play area (cells may be non-square, like the original game)
      const w = Math.max(220, Math.floor(wrap.w));
      const h = Math.max(320, Math.floor(wrap.h));
      setBoardW((prev) => (prev === w ? prev : w));
      setBoardH((prev) => (prev === h ? prev : h));
      return;
    }
    const availH = Math.max(320, Math.floor(wrap.h));
    const w = Math.max(220, Math.min(460, Math.floor(availH / 2), Math.floor(wrap.w - 260)));
    setBoardW((prev) => (prev === w ? prev : w));
    setBoardH((prev) => (prev === w * 2 ? prev : w * 2));
  }, [wrap, full]);

  const cellW = boardW / COLS;
  const cellH = boardH / ROWS;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(boardW * dpr);
    canvas.height = Math.round(boardH * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, [boardW, boardH]);

  // ---------- rules ----------
  const isValid = (cells: [number, number][], row: number, col: number) => {
    const { board } = g.current;
    for (const [dr, dc] of cells) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== null) return false;
    }
    return true;
  };

  const spawnParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 6; i++) {
      g.current.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6 - 3,
        life: 30 + Math.random() * 20,
        maxLife: 50,
        color,
        r: 2 + Math.random() * 3,
      });
    }
  };

  const spawnPiece = () => {
    const s = g.current;
    if (!s.next) s.next = randomPiece();
    s.current = s.next;
    s.current.row = 0;
    s.current.col = Math.floor(COLS / 2) - 1;
    s.next = randomPiece();
    if (!isValid(s.current.cells, s.current.row, s.current.col)) endGame();
  };

  const checkMilestone = () => {
    const s = g.current;
    for (const m of SCORE_MILESTONES) {
      if (s.score >= m && s.lastMilestone < m) {
        s.lastMilestone = m;
        let idx = Math.floor(Math.random() * CONGRATS.length);
        if (idx === s.lastCongrats) idx = (idx + 1) % CONGRATS.length;
        s.lastCongrats = idx;
        showToast(CONGRATS[idx]);
        break;
      }
    }
  };

  const lockPiece = () => {
    const s = g.current;
    const p = s.current;
    if (!p) return;
    for (const [dr, dc] of p.cells) {
      const r = p.row + dr;
      const c = p.col + dc;
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) s.board[r][c] = p.color;
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (s.board[r].every((c) => c !== null)) {
        for (let c = 0; c < COLS; c++) spawnParticles((c + 0.5) * cellW, (r + 0.5) * cellH, s.board[r][c] as string);
        s.board.splice(r, 1);
        s.board.unshift(Array<string | null>(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      for (let i = 0; i < cleared; i++) window.setTimeout(() => beep(600 + i * 150, 0.12, 'square', 0.1), i * 80);
      const oldLevel = s.level;
      s.lines += cleared;
      s.score += cleared * 100 * s.level + (cleared === 4 ? 400 * s.level : 0);
      s.level = Math.floor(s.lines / 10) + 1;
      if (s.level > oldLevel) {
        beep(800, 0.1, 'triangle', 0.12);
        window.setTimeout(() => beep(1000, 0.1, 'triangle', 0.12), 100);
        showToast('LEVEL UP!');
      }
      checkMilestone();
    } else {
      s.score += 10;
      checkMilestone();
    }
    s.dropInterval = Math.max(50, 800 - (s.level - 1) * 70);
    syncHud();
    spawnPiece();
    s.lastDrop = performance.now();
  };

  const movePiece = (dRow: number, dCol: number) => {
    const s = g.current;
    const p = s.current;
    if (!s.running || s.paused || s.over || !p) return false;
    if (isValid(p.cells, p.row + dRow, p.col + dCol)) {
      p.row += dRow;
      p.col += dCol;
      return true;
    }
    return false;
  };

  const rotatePiece = () => {
    const s = g.current;
    const p = s.current;
    if (!s.running || s.paused || s.over || !p) return;
    const turned = rotateCells(p);
    if (isValid(turned, p.row, p.col)) { p.cells = turned; beep(500, 0.06); return; }
    for (const kick of [1, -1, 2, -2]) {
      if (isValid(turned, p.row, p.col + kick)) { p.cells = turned; p.col += kick; beep(500, 0.06); return; }
    }
  };

  const hardDrop = () => {
    const s = g.current;
    const p = s.current;
    if (!s.running || s.paused || s.over || !p) return;
    while (isValid(p.cells, p.row + 1, p.col)) p.row++;
    beep(150, 0.1, 'triangle', 0.1);
    lockPiece();
  };

  const softDropOnce = () => {
    if (movePiece(1, 0)) beep(300, 0.05);
  };

  const endGame = () => {
    const s = g.current;
    s.running = false;
    s.over = true;
    beep(200, 0.3, 'sawtooth', 0.2);
    beep(150, 0.4, 'sawtooth', 0.18);
    setBest((prev) => {
      const next = Math.max(prev, s.score);
      try { localStorage.setItem('lifeos-tetris-best', String(next)); } catch { /* ignore */ }
      return next;
    });
    setPhase('over');
  };

  const startGame = () => {
    initAudio();
    const s = g.current;
    s.board = emptyBoard();
    s.score = 0;
    s.level = 1;
    s.lines = 0;
    s.lastMilestone = 0;
    s.particles = [];
    s.running = true;
    s.paused = false;
    s.over = false;
    s.dropInterval = 800;
    s.lastDrop = performance.now();
    s.next = randomPiece();
    syncHud();
    setToast(null);
    spawnPiece();
    setPhase('running');
  };

  const togglePause = () => {
    const s = g.current;
    if (!s.running || s.over) return;
    s.paused = !s.paused;
    if (!s.paused) s.lastDrop = performance.now();
    setPhase(s.paused ? 'paused' : 'running');
  };

  // ---------- drawing ----------
  const drawCell = (ctx: CanvasRenderingContext2D, col: number, row: number, color: string, w: number, h: number) => {
    const x = col * w;
    const y = row * h;
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x + 1, y + 1, w - 2, (h - 2) * 0.35);
    ctx.fillRect(x + 1, y + 1, (w - 2) * 0.35, h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  };

  const drawBoard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const s = g.current;
    ctx.clearRect(0, 0, boardW, boardH);
    ctx.fillStyle = 'rgba(8,8,20,0.55)';
    ctx.fillRect(0, 0, boardW, boardH);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 0.5;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * cellW, 0); ctx.lineTo(c * cellW, boardH); ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * cellH); ctx.lineTo(boardW, r * cellH); ctx.stroke();
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (s.board[r][c] !== null) drawCell(ctx, c, r, s.board[r][c] as string, cellW, cellH);
      }
    }
    const p = s.current;
    if (p && s.running && !s.over) {
      let ghostRow = p.row;
      while (isValid(p.cells, ghostRow + 1, p.col)) ghostRow++;
      if (ghostRow !== p.row) {
        for (const [dr, dc] of p.cells) {
          const r = ghostRow + dr;
          const c = p.col + dc;
          if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(c * cellW + 1, r * cellH + 1, cellW - 2, cellH - 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.strokeRect(c * cellW + 1, r * cellH + 1, cellW - 2, cellH - 2);
          }
        }
      }
      for (const [dr, dc] of p.cells) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) drawCell(ctx, c, r, p.color, cellW, cellH);
      }
    }
    for (const pt of s.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const rr = parseInt(pt.color.slice(1, 3), 16);
      const gg = parseInt(pt.color.slice(3, 5), 16);
      const bb = parseInt(pt.color.slice(5, 7), 16);
      ctx.fillStyle = `rgba(${rr},${gg},${bb},${alpha})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawNextOn = (canvas: HTMLCanvasElement | null) => {
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const np = g.current.next;
    if (!np) return;
    const ns = Math.min(18, Math.floor(w / 6));
    const minR = Math.min(...np.cells.map((c) => c[0]));
    const minC = Math.min(...np.cells.map((c) => c[1]));
    const maxR = Math.max(...np.cells.map((c) => c[0]));
    const maxC = Math.max(...np.cells.map((c) => c[1]));
    const pw = (maxC - minC + 1) * ns;
    const ph = (maxR - minR + 1) * ns;
    const ox = (w - pw) / 2;
    const oy = (h - ph) / 2;
    for (const [dr, dc] of np.cells) {
      const x = ox + (dc - minC) * ns;
      const y = oy + (dr - minR) * ns;
      const grad = ctx.createLinearGradient(x, y, x + ns, y + ns);
      grad.addColorStop(0, np.color);
      grad.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, ns - 2, ns - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(x + 1, y + 1, ns - 2, (ns - 2) * 0.3);
    }
  };

  const drawNext = () => {
    drawNextOn(nextRef.current);
    drawNextOn(nextMobileRef.current);
  };

  // ---------- main loop ----------
  useEffect(() => {
    const loop = (timestamp: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const s = g.current;
      if (s.running && !s.paused && !s.over) {
        if (timestamp - s.lastDrop > s.dropInterval) {
          if (!movePiece(1, 0)) lockPiece();
          else s.lastDrop = timestamp;
        }
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.15; pt.life--;
          if (pt.life <= 0) s.particles.splice(i, 1);
        }
      }
      drawBoard();
      drawNext();
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardW, boardH]);

  // ---------- keyboard ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = g.current;
      if (!s.running || s.paused) {
        if ((e.code === 'Space' || e.code === 'Enter') && phaseRef.current === 'idle') { e.preventDefault(); startGame(); }
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); rotatePiece(); }
      else if (e.code === 'ArrowDown') { e.preventDefault(); softDropOnce(); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); if (movePiece(0, -1)) beep(300, 0.05); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); if (movePiece(0, 1)) beep(300, 0.05); }
      else if (e.code === 'KeyD' || e.code === 'KeyS') { e.preventDefault(); hardDrop(); }
      else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); togglePause(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // auto-pause when the tab hides
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && g.current.running && !g.current.paused) togglePause();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- touch zones on the board ----------
  const touchRef = useRef({ x: 0, y: 0, t: 0, moved: false, zone: null as 'left' | 'right' | 'middle' | null, timer: 0 as number | undefined, repeat: 0 as number | undefined });
  const stopRepeat = () => {
    const t = touchRef.current;
    if (t.timer) window.clearTimeout(t.timer);
    if (t.repeat) window.clearInterval(t.repeat);
    t.timer = undefined;
    t.repeat = undefined;
    t.zone = null;
  };
  const startRepeat = (zone: 'left' | 'right' | 'middle') => {
    stopRepeat();
    const s = g.current;
    if (!s.running || s.paused || s.over) return;
    touchRef.current.zone = zone;
    touchRef.current.timer = window.setTimeout(() => {
      if (zone === 'middle') {
        touchRef.current.repeat = window.setInterval(() => {
          if (!movePiece(1, 0)) { lockPiece(); stopRepeat(); }
        }, 50);
      } else {
        const d = zone === 'left' ? -1 : 1;
        touchRef.current.repeat = window.setInterval(() => {
          if (!movePiece(0, d)) stopRepeat();
          else beep(300, 0.05);
        }, 90);
      }
    }, 280);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    initAudio();
    if (e.touches.length !== 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    touchRef.current = { ...touchRef.current, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), moved: false };
    if (g.current.running && !g.current.paused && !g.current.over) {
      if (x < rect.width * 0.25) startRepeat('left');
      else if (x > rect.width * 0.75) startRepeat('right');
      else startRepeat('middle');
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!g.current.running || g.current.paused || g.current.over) return;
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    if (Math.abs(x - touchRef.current.x) > 10 || Math.abs(y - touchRef.current.y) > 10) {
      touchRef.current.moved = true;
      stopRepeat();
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    stopRepeat();
    if (!g.current.running || g.current.paused || g.current.over) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchRef.current.x;
    const dy = touch.clientY - touchRef.current.y;
    const dt = Date.now() - touchRef.current.t;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (dt < 300 && absDx < 20 && absDy < 20 && !touchRef.current.moved) {
      const rect = canvas.getBoundingClientRect();
      const tapX = touch.clientX - rect.left;
      if (tapX < rect.width * 0.25) { if (movePiece(0, -1)) beep(300, 0.05); }
      else if (tapX > rect.width * 0.75) { if (movePiece(0, 1)) beep(300, 0.05); }
      else rotatePiece();
      return;
    }
    if (absDy > absDx && absDy > 30) {
      if (dy > 0) hardDrop();
      else rotatePiece();
    } else if (absDx > absDy && absDx > 30) {
      if (dx < 0) { if (movePiece(0, -1)) beep(300, 0.05); }
      else if (movePiece(0, 1)) beep(300, 0.05);
    }
  };

  // ---------- hold-to-repeat buttons ----------
  const holdRef = useRef<number | undefined>(undefined);
  const startHold = (fn: () => void, ms = 90) => {
    fn();
    holdRef.current = window.setInterval(fn, ms);
  };
  const stopHold = () => {
    if (holdRef.current) window.clearInterval(holdRef.current);
    holdRef.current = undefined;
  };

  const running = phase === 'running';
  const paused = phase === 'paused';
  const fullNarrow = full && narrow;

  return (
    <section className={`tetris-card${full ? ' tetris-full' : ''}${fullNarrow ? ' tetris-narrow' : ''}`} aria-label={tr('Tetris game')}>
      <div className="tetris-bg" aria-hidden="true">
        <span className="tetris-blob tetris-blob-a" />
        <span className="tetris-blob tetris-blob-b" />
        <span className="tetris-blob tetris-blob-c" />
        <span className="tetris-fall tetris-fall-1">■</span>
        <span className="tetris-fall tetris-fall-2">■</span>
        <span className="tetris-fall tetris-fall-3">■</span>
        <span className="tetris-fall tetris-fall-4">■</span>
        <span className="tetris-fall tetris-fall-5">■</span>
      </div>

      <div className="tetris-head">
        <div className="tetris-title">
          <span className="tetris-logo"><Gamepad2 size={18} /></span>
          <div>
            <h3>Tetris</h3>
            <p>{tr('Take a break, play a round.')}</p>
          </div>
        </div>
        <div className="tetris-head-actions">
          {best > 0 && (
            <span className="tetris-best"><Trophy size={13} /> {best}</span>
          )}
          <button type="button" className="tetris-icon-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? tr('Unmute sound') : tr('Mute sound')}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          {(running || paused) && (
            <button type="button" className="tetris-icon-btn" onClick={togglePause} aria-label={paused ? tr('Resume') : tr('Pause')}>
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
        </div>
      </div>

      <div className="tetris-body" ref={bodyRef}>
        <div className="tetris-board-wrap" ref={boardWrapRef}>
          <canvas
            ref={canvasRef}
            className="tetris-canvas"
            style={{ width: boardW, height: boardH }}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            role="img"
            aria-label={tr('Tetris board')}
          />
          {fullNarrow && (
            <>
              <div className="tetris-mobile-hud">
                <div className="tetris-mobile-stats">
                  <span><i>{tr('Score')}</i><b>{hud.score}</b></span>
                  <span><i>{tr('Level')}</i><b>{hud.level}</b></span>
                  <span><i>{tr('Lines')}</i><b>{hud.lines}</b></span>
                </div>
                <div className="tetris-mobile-next"><canvas ref={nextMobileRef} width={60} height={40} /></div>
              </div>
              <div className="tetris-mobile-actions">
                <button type="button" className="tetris-round-btn" aria-label={tr('Soft drop')} onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); initAudio(); softDropOnce(); }} onClick={(e) => { e.stopPropagation(); softDropOnce(); }}>↓</button>
                <button type="button" className="tetris-round-btn" aria-label={tr('Hard drop')} onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); initAudio(); hardDrop(); }} onClick={(e) => { e.stopPropagation(); hardDrop(); }}>⤓</button>
              </div>
            </>
          )}
          {phase === 'idle' && (
            <div className="tetris-overlay">
              <p className="tetris-overlay-title">TETRIS</p>
              <p className="tetris-overlay-sub">{tr('Arrows or swipe to move · tap to rotate')}</p>
              <button type="button" className="tetris-start-btn" onClick={startGame}>
                <Play size={16} /> {tr('Start')}
              </button>
            </div>
          )}
          {phase === 'paused' && (
            <div className="tetris-overlay">
              <p className="tetris-overlay-title">{tr('Paused')}</p>
              <button type="button" className="tetris-start-btn" onClick={togglePause}>
                <Play size={16} /> {tr('Resume')}
              </button>
            </div>
          )}
          {phase === 'over' && (
            <div className="tetris-overlay">
              <p className="tetris-overlay-title tetris-gameover">{tr('Game over')}</p>
              <p className="tetris-overlay-sub">{tr('Score')} {hud.score} · {tr('Level')} {hud.level} · {tr('Lines')} {hud.lines}</p>
              <button type="button" className="tetris-start-btn" onClick={startGame}>
                <RotateCw size={16} /> {tr('Play again')}
              </button>
            </div>
          )}
          {toast && <div className="tetris-toast" role="status">{toast}</div>}
        </div>

        <div className="tetris-side">
          <div className="tetris-stats">
            <div className="tetris-stat"><span>{tr('Score')}</span><b>{hud.score}</b></div>
            <div className="tetris-stat"><span>{tr('Level')}</span><b>{hud.level}</b></div>
            <div className="tetris-stat"><span>{tr('Lines')}</span><b>{hud.lines}</b></div>
          </div>
          <div className="tetris-next">
            <span>{tr('Next')}</span>
            <canvas ref={nextRef} width={96} height={64} />
          </div>
          <div className="tetris-pad" aria-label={tr('Game controls')}>
            <button type="button" aria-label={tr('Move left')} onPointerDown={() => startHold(() => { if (movePiece(0, -1)) beep(300, 0.05); })} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}><ChevronLeft size={20} /></button>
            <button type="button" aria-label={tr('Rotate')} onClick={rotatePiece}><RotateCw size={18} /></button>
            <button type="button" aria-label={tr('Move right')} onPointerDown={() => startHold(() => { if (movePiece(0, 1)) beep(300, 0.05); })} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}><ChevronRight size={20} /></button>
            <button type="button" aria-label={tr('Soft drop')} onPointerDown={() => startHold(() => { movePiece(1, 0); }, 50)} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}><ChevronDown size={20} /></button>
            <button type="button" aria-label={tr('Hard drop')} onClick={hardDrop}><ArrowDownToLine size={18} /></button>
          </div>
          <p className="tetris-hint">{tr('Keyboard: arrows to move, space to rotate, P to pause.')}</p>
        </div>
      </div>
    </section>
  );
}
