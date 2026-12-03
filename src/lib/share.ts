// Premium share cards: any page calls openShareCard({...}) and the share sheet
// draws a high-resolution image (no extra libraries) that can be shared,
// saved or copied as text.

export type ShareStat = { label: string; value: string | number };
export type ShareListItem = { text: string; done?: boolean };
export type SharePayload = {
  /** Small label at the top, e.g. "Achievement", "My day", "Goal". */
  kind: string;
  emoji?: string;
  title: string;
  subtitle?: string;
  /** Longer text, shown as a quote (diary, notes, any text). */
  text?: string;
  stats?: ShareStat[];
  items?: ShareListItem[];
  /** 0–100: shows a progress ring. */
  progress?: number;
  progressLabel?: string;
  /** Preferred style for this kind of card. */
  theme?: ShareTheme;
  /** Open the sheet with the text editor already showing. */
  edit?: boolean;
  /** Draw a bold "invite" card (for Instagram/social) instead of a data card. */
  invite?: boolean;
  /** The share link, shown on invite cards. */
  link?: string;
  /** Preferred initial format for the share sheet. */
  format?: ShareFormat;
};

export type ShareTheme = 'aurora' | 'midnight' | 'emerald' | 'sunset' | 'ocean' | 'paper';
export type ShareFormat = 'portrait' | 'story' | 'square';

export const SHARE_THEMES: { id: ShareTheme; label: string; swatch: string }[] = [
  { id: 'aurora', label: 'Graphite', swatch: 'radial-gradient(circle at 75% 20%,#4f46e5,#10111d 62%)' },
  { id: 'midnight', label: 'Black & gold', swatch: 'radial-gradient(circle at 75% 20%,#b8922f,#0f0f10 62%)' },
  { id: 'emerald', label: 'Emerald', swatch: 'radial-gradient(circle at 75% 20%,#059669,#0a1612 62%)' },
  { id: 'sunset', label: 'Rose', swatch: 'radial-gradient(circle at 75% 20%,#e11d48,#180f12 62%)' },
  { id: 'ocean', label: 'Ocean', swatch: 'radial-gradient(circle at 75% 20%,#0284c7,#0a131d 62%)' },
  { id: 'paper', label: 'Paper', swatch: 'linear-gradient(135deg,#fbf8f2,#efe7d8)' },
];

export const SHARE_FORMATS: { id: ShareFormat; label: string; w: number; h: number }[] = [
  { id: 'portrait', label: 'Post 4:5', w: 1080, h: 1350 },
  { id: 'square', label: 'Square', w: 1080, h: 1080 },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920 },
];

export function openShareCard(payload: SharePayload) {
  window.dispatchEvent(new CustomEvent<SharePayload>('lifeos:share-card', { detail: payload }));
}

/** Plain-text version for "Copy text" and apps that only take text. */
export function shareText(payload: SharePayload) {
  if (payload.invite) return `${payload.emoji ? `${payload.emoji} ` : ''}${payload.title}\n\n\uD83D\uDC46 Answer anonymously (no account needed):\n${payload.link ?? ''}\n\n— via Life OS`;
  const lines = [`${payload.emoji ? `${payload.emoji} ` : ''}${payload.title}`];
  if (payload.subtitle) lines.push(payload.subtitle);
  if (typeof payload.progress === 'number') lines.push(`${Math.round(payload.progress)}%${payload.progressLabel ? ` ${payload.progressLabel}` : ''}`);
  if (payload.stats?.length) lines.push(payload.stats.map((stat) => `${stat.label}: ${stat.value}`).join(' · '));
  if (payload.items?.length) lines.push(...payload.items.map((item) => `${item.done ? '✅' : '▫️'} ${item.text}`));
  if (payload.text) lines.push('', payload.text);
  lines.push('', '— Life OS');
  return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/* Canvas renderer                                                     */
/* ------------------------------------------------------------------ */

type Palette = { bg: string[]; glowA: string; glowB: string; ink: string; soft: string; faint: string; accent: string; accent2: string; panel: string; line: string; dark: boolean };

const PALETTES: Record<ShareTheme, Palette> = {
  aurora: { bg: ['#0c0d16', '#10111d', '#0a0b12'], glowA: 'rgba(99,102,241,.30)', glowB: 'rgba(139,92,246,.12)', ink: '#f8fafc', soft: 'rgba(226,232,240,.72)', faint: 'rgba(226,232,240,.42)', accent: '#a5b4fc', accent2: '#c4b5fd', panel: 'rgba(255,255,255,.035)', line: 'rgba(255,255,255,.10)', dark: true },
  midnight: { bg: ['#0a0a0b', '#0f0f10', '#0b0a08'], glowA: 'rgba(212,175,55,.22)', glowB: 'rgba(212,175,55,.06)', ink: '#faf7f0', soft: 'rgba(250,247,240,.70)', faint: 'rgba(250,247,240,.40)', accent: '#e6c36a', accent2: '#f5e1a4', panel: 'rgba(255,255,255,.03)', line: 'rgba(230,195,106,.22)', dark: true },
  emerald: { bg: ['#07110e', '#0a1612', '#060d0b'], glowA: 'rgba(16,185,129,.24)', glowB: 'rgba(20,184,166,.08)', ink: '#f0fdf8', soft: 'rgba(220,252,238,.72)', faint: 'rgba(220,252,238,.42)', accent: '#6ee7b7', accent2: '#a7f3d0', panel: 'rgba(255,255,255,.035)', line: 'rgba(110,231,183,.16)', dark: true },
  sunset: { bg: ['#130c0e', '#180f12', '#0f0a0b'], glowA: 'rgba(244,114,128,.22)', glowB: 'rgba(251,146,60,.08)', ink: '#fff7f7', soft: 'rgba(255,237,238,.72)', faint: 'rgba(255,237,238,.42)', accent: '#fda4af', accent2: '#fecdd3', panel: 'rgba(255,255,255,.035)', line: 'rgba(253,164,175,.16)', dark: true },
  ocean: { bg: ['#070e16', '#0a131d', '#060b11'], glowA: 'rgba(56,189,248,.22)', glowB: 'rgba(59,130,246,.08)', ink: '#f0f9ff', soft: 'rgba(224,242,254,.72)', faint: 'rgba(224,242,254,.42)', accent: '#7dd3fc', accent2: '#bae6fd', panel: 'rgba(255,255,255,.035)', line: 'rgba(125,211,252,.16)', dark: true },
  paper: { bg: ['#fbf8f2', '#f6f1e7', '#efe7d8'], glowA: 'rgba(217,180,120,.22)', glowB: 'rgba(217,180,120,.08)', ink: '#1c1917', soft: 'rgba(41,37,36,.72)', faint: 'rgba(41,37,36,.42)', accent: '#a16207', accent2: '#ca8a04', panel: 'rgba(255,255,255,.55)', line: 'rgba(120,53,15,.12)', dark: false },
};

const SANS = 'Inter, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, -apple-system, "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Songti SC", "Noto Serif SC", serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Split into wrap-able pieces: words for Latin, single characters for CJK. */
function tokens(text: string) {
  return text.match(/[　-鿿가-힯＀-￯]|[^\s　-鿿가-힯＀-￯]+|\s+/g) ?? [];
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n/)) {
    let line = '';
    for (const token of tokens(paragraph)) {
      const next = line + token;
      if (ctx.measureText(next).width <= maxWidth || !line.trim()) {
        // A single token wider than the line (a long URL): hard-break it.
        if (ctx.measureText(next).width > maxWidth && !line.trim()) {
          let piece = '';
          for (const char of token) { if (ctx.measureText(piece + char).width > maxWidth) { lines.push(piece); piece = char; } else piece += char; }
          line = piece;
        } else line = next;
      } else { lines.push(line.trimEnd()); line = token.trimStart(); }
      if (lines.length > maxLines) break;
    }
    lines.push(line.trimEnd());
    if (lines.length > maxLines) break;
  }
  const clipped = lines.length > maxLines;
  const out = lines.slice(0, maxLines);
  if (clipped && out.length) {
    let last = out[out.length - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    out[out.length - 1] = `${last.trimEnd()}…`;
  }
  return out;
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const g = ctx.createLinearGradient(x, y, x + size, y + size);
  g.addColorStop(0, '#6366f1'); g.addColorStop(.55, '#8b5cf6'); g.addColorStop(1, '#ec4899');
  ctx.fillStyle = g; roundRect(ctx, x, y, size, size, size * .3); ctx.fill();
  const cx = x + size / 2, cy = y + size / 2, r = size * .22;
  ctx.lineWidth = size * .08; ctx.strokeStyle = 'rgba(255,255,255,.25)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI * .85); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, size * .055, 0, Math.PI * 2); ctx.fill();
}

export type RenderOptions = { theme: ShareTheme; format: ShareFormat; name?: string; date?: string };

function drawInvite(ctx: CanvasRenderingContext2D, W: number, H: number, p: Palette, payload: SharePayload) {
  const cx = W / 2;
  const M = 54;
  // Rounded card with a soft inner border.
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 24;
  ctx.fillStyle = p.panel; roundRect(ctx, M, M, W - M * 2, H - M * 2, 60); ctx.fill(); ctx.restore();
  ctx.strokeStyle = p.line; ctx.lineWidth = 2; roundRect(ctx, M, M, W - M * 2, H - M * 2, 60); ctx.stroke();

  // Playful scatter of reactions across the top.
  const reactions = ['\uD83D\uDCAC', '\uD83D\uDD25', '\uD83D\uDC9B', '\u2728', '\uD83D\uDE42', '\uD83D\uDC40', '\uD83C\uDF1F', '\uD83E\uDD14'];
  const bandTop = H * 0.12, bandH = H * 0.12;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  reactions.forEach((emoji, i) => {
    const ex = M + 90 + (W - M * 2 - 180) * (i / (reactions.length - 1)) + (rnd() - 0.5) * 50;
    const ey = bandTop + rnd() * bandH;
    const size = 46 + rnd() * 34;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate((rnd() - 0.5) * 0.5); ctx.globalAlpha = 0.9;
    ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 0, 0); ctx.restore();
  });

  // Centre group: big emoji badge + caption + CTA pill.
  ctx.textAlign = 'center';
  let titleSize = H > 1700 ? 100 : H > 1200 ? 82 : 70, lines: string[] = [];
  for (; titleSize >= 54; titleSize -= 4) { ctx.font = `800 ${titleSize}px ${SANS}`; lines = wrap(ctx, payload.title || 'What do you think about me?', W - M * 2 - 120, 4); if (lines.length <= 4) break; }
  const titleLH = titleSize * 1.12;
  const badgeR = H > 1700 ? 150 : 120;
  const pillH = 92;
  const groupH = badgeR * 2 + 54 + lines.length * titleLH + 54 + pillH;
  let y = (H - groupH) / 2 + badgeR;

  // Badge: a saturated brand gradient, so even a white emoji reads clearly.
  // The old white badge made the default speech-balloon emoji invisible:
  // a white balloon on a white circle.
  ctx.save();
  const bg = ctx.createLinearGradient(cx - badgeR, y - badgeR, cx + badgeR, y + badgeR);
  bg.addColorStop(0, '#6366f1'); bg.addColorStop(.55, '#8b5cf6'); bg.addColorStop(1, '#ec4899');
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, y, badgeR, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.font = `${badgeR * 1.05}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",${SANS}`; ctx.textBaseline = 'middle';
  ctx.fillText(payload.emoji || '\uD83D\uDCAC', cx, y + badgeR * 0.06);
  ctx.restore();
  y += badgeR + 54 + titleSize * 0.5;

  // Caption
  ctx.fillStyle = p.ink; ctx.font = `800 ${titleSize}px ${SANS}`; ctx.textBaseline = 'alphabetic';
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * titleLH));
  y += (lines.length - 1) * titleLH + 54 + pillH / 2;

  // CTA pill: "Answer anonymously"
  ctx.font = `700 40px ${SANS}`;
  const label = '\uD83D\uDC46  Tap the link \u00B7 100% anonymous';
  const pw = Math.min(W - M * 2 - 40, ctx.measureText(label).width + 90);
  ctx.save();
  const pg = ctx.createLinearGradient(cx - pw / 2, 0, cx + pw / 2, 0);
  pg.addColorStop(0, p.accent); pg.addColorStop(1, p.accent2);
  ctx.fillStyle = pg; roundRect(ctx, cx - pw / 2, y - pillH / 2, pw, pillH, pillH / 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = p.dark ? '#0b0b12' : '#1c1917'; ctx.font = `700 40px ${SANS}`; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, y + 2);

  // Footer: host + brand
  ctx.textBaseline = 'alphabetic';
  let host = '';
  try { if (payload.link) host = new URL(payload.link).host; } catch { host = ''; }
  ctx.fillStyle = p.soft; ctx.font = `600 32px ${SANS}`;
  if (host) ctx.fillText(host, cx, H - M - 96);
  drawMark(ctx, cx - 92, H - M - 78, 40);
  ctx.fillStyle = p.ink; ctx.font = `700 34px ${SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Life OS', cx - 40, H - M - 58);
  ctx.textAlign = 'center';
}

export async function renderShareCard(payload: SharePayload, options: RenderOptions): Promise<HTMLCanvasElement> {
  try { await Promise.all([document.fonts.load(`800 72px Inter`), document.fonts.load(`500 36px Inter`)]); } catch { /* system font fallback */ }
  const fmt = SHARE_FORMATS.find((f) => f.id === options.format) ?? SHARE_FORMATS[0];
  const p = PALETTES[options.theme] ?? PALETTES.aurora;
  const W = fmt.w, H = fmt.h;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background: deep gradient, two soft glows, a fine grain, and a faint ring pattern.
  const bg = ctx.createLinearGradient(0, 0, W, H);
  p.bg.forEach((color, index) => bg.addColorStop(index / (p.bg.length - 1), color));
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = (gx: number, gy: number, r: number, color: string) => { const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); };
  glow(W * .88, H * .04, W * .9, p.glowA);
  glow(W * .08, H * 1.02, W * .85, p.glowB);
  ctx.save(); ctx.globalAlpha = p.dark ? .025 : .03; ctx.strokeStyle = p.ink; ctx.lineWidth = 1.5;
  for (let r = 160; r < W * .9; r += 110) { ctx.beginPath(); ctx.arc(W * .92, H * .06, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = p.dark ? .035 : .03;
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = rand() > .5 ? '#fff' : '#000'; ctx.fillRect(rand() * W, rand() * H, 2, 2); }
  ctx.restore();

  if (payload.invite) { drawInvite(ctx, W, H, p, payload); return canvas; }

  // Glass panel
  const M = 60;
  const px = M, py = M, pw = W - M * 2, ph = H - M * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
  ctx.fillStyle = p.panel; roundRect(ctx, px, py, pw, ph, 56); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = p.line; ctx.lineWidth = 2; roundRect(ctx, px, py, pw, ph, 56); ctx.stroke();
  // Top highlight
  const hl = ctx.createLinearGradient(px, py, px + pw, py);
  hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(.5, p.dark ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.9)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl; ctx.fillRect(px + 80, py, pw - 160, 2);

  const IX = px + 72, IW = pw - 144;

  // Header: brand + kind pill
  drawMark(ctx, IX, py + 64, 64);
  ctx.fillStyle = p.ink; ctx.font = `800 34px ${SANS}`; ctx.textBaseline = 'middle';
  ctx.fillText('Life OS', IX + 84, py + 96);
  const kind = (payload.kind || 'Shared').toUpperCase();
  ctx.font = `700 24px ${SANS}`;
  const kw = ctx.measureText(kind).width + 52;
  const kx = IX + IW - kw, ky = py + 72;
  ctx.fillStyle = p.dark ? 'rgba(255,255,255,.05)' : 'rgba(120,53,15,.06)'; roundRect(ctx, kx, ky, kw, 48, 24); ctx.fill();
  ctx.strokeStyle = p.line; ctx.lineWidth = 2; roundRect(ctx, kx, ky, kw, 48, 24); ctx.stroke();
  ctx.fillStyle = p.accent; ctx.fillText(kind, kx + 26, ky + 25);

  // ---- Measure body blocks, then place them centred in the space left ----
  const top = py + 190, bottom = py + ph - 170;
  const avail = bottom - top;
  type Block = { h: number; draw: (y: number) => void };
  const blocks: Block[] = [];
  const short = H <= 1100;

  const busy = Boolean(payload.items?.length || payload.text) && typeof payload.progress === 'number' || Boolean(payload.text && short);
  if (payload.emoji && !(short && payload.text)) {
    const size = short || busy ? 92 : 120;
    blocks.push({ h: size + 24, draw: (y) => { ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",${SANS}`; ctx.textBaseline = 'top'; ctx.fillText(payload.emoji!, IX - 4, y); } });
  }

  // Title: auto-size to fit at most 3 lines
  let titleSize = short ? 68 : 78, titleLines: string[] = [];
  for (; titleSize >= 44; titleSize -= 4) { ctx.font = `800 ${titleSize}px ${SANS}`; titleLines = wrap(ctx, payload.title || ' ', IW, 3); if (titleLines.length <= 2 || titleSize <= 52) break; }
  const titleLH = titleSize * 1.14;
  blocks.push({ h: titleLines.length * titleLH + 8, draw: (y) => { ctx.font = `800 ${titleSize}px ${SANS}`; ctx.fillStyle = p.ink; ctx.textBaseline = 'top'; titleLines.forEach((line, i) => ctx.fillText(line, IX, y + i * titleLH)); } });

  if (payload.subtitle) {
    ctx.font = `500 34px ${SANS}`; const sub = wrap(ctx, payload.subtitle, IW, 2);
    blocks.push({ h: sub.length * 46 + 6, draw: (y) => { ctx.font = `500 34px ${SANS}`; ctx.fillStyle = p.soft; ctx.textBaseline = 'top'; sub.forEach((line, i) => ctx.fillText(line, IX, y + 6 + i * 46)); } });
  }

  if (typeof payload.progress === 'number') {
    const value = Math.max(0, Math.min(100, payload.progress));
    const R = short || payload.items?.length ? 88 : 112;
    blocks.push({ h: R * 2 + 30, draw: (y) => {
      const cx = IX + R, cy = y + 20 + R;
      ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.strokeStyle = p.dark ? 'rgba(255,255,255,.08)' : 'rgba(120,53,15,.10)'; ctx.beginPath(); ctx.arc(cx, cy, R - 13, 0, Math.PI * 2); ctx.stroke();
      const rg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, p.accent); rg.addColorStop(1, p.accent2);
      ctx.strokeStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, R - 13, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * value) / 100); if (value > 0) ctx.stroke();
      ctx.fillStyle = p.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.round(R * .55)}px ${SANS}`; ctx.fillText(`${Math.round(value)}%`, cx, cy + 2); ctx.textAlign = 'left';
      if (payload.progressLabel) { ctx.font = `600 34px ${SANS}`; ctx.fillStyle = p.soft; const lines = wrap(ctx, payload.progressLabel, IW - R * 2 - 48, 3); lines.forEach((line, i) => ctx.fillText(line, IX + R * 2 + 48, cy - ((lines.length - 1) * 44) / 2 + i * 44)); }
    } });
  }

  if (payload.stats?.length) {
    const stats = payload.stats.slice(0, 4);
    const cols = stats.length === 3 ? 3 : Math.min(2, stats.length);
    const rows = Math.ceil(stats.length / cols);
    const gap = 22, tw = (IW - gap * (cols - 1)) / cols, th = short ? 132 : 150;
    blocks.push({ h: rows * th + (rows - 1) * gap + 10, draw: (y) => {
      stats.forEach((stat, i) => {
        const cx = IX + (i % cols) * (tw + gap), cy = y + 10 + Math.floor(i / cols) * (th + gap);
        ctx.fillStyle = p.dark ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.7)'; roundRect(ctx, cx, cy, tw, th, 30); ctx.fill();
        ctx.strokeStyle = p.line; ctx.lineWidth = 2; roundRect(ctx, cx, cy, tw, th, 30); ctx.stroke();
        let vs = cols === 3 ? 54 : 62; const value = String(stat.value);
        ctx.font = `800 ${vs}px ${SANS}`; while (ctx.measureText(value).width > tw - 48 && vs > 30) { vs -= 4; ctx.font = `800 ${vs}px ${SANS}`; }
        ctx.fillStyle = p.ink; ctx.textBaseline = 'top'; ctx.fillText(value, cx + 26, cy + 24);
        ctx.font = `600 ${cols === 3 ? 24 : 26}px ${SANS}`; ctx.fillStyle = p.faint; ctx.fillText(wrap(ctx, stat.label.toUpperCase(), tw - 48, 1)[0] ?? '', cx + 26, cy + th - 50);
      });
    } });
  }

  if (payload.items?.length) {
    ctx.font = `500 34px ${SANS}`;
    const usedSoFar = blocks.reduce((sum, block) => sum + block.h, 0) + blocks.length * 20 + (payload.text ? 220 : 0);
    const fits = Math.floor((avail - usedSoFar - 50) / 58);
    const maxItems = Math.max(2, Math.min(short ? 5 : H > 1500 ? 10 : 7, fits));
    const list = payload.items.slice(0, maxItems).map((item) => ({ ...item, line: wrap(ctx, item.text, IW - 70, 1)[0] ?? '' }));
    const more = payload.items.length - list.length;
    const rowH = 58;
    blocks.push({ h: list.length * rowH + (more > 0 ? 44 : 0) + 8, draw: (y) => {
      list.forEach((item, i) => {
        const ry = y + 8 + i * rowH, cy = ry + 21;
        if (item.done) { ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(IX + 18, cy, 18, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = p.dark ? '#0b0b12' : '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(IX + 9, cy); ctx.lineTo(IX + 16, cy + 7); ctx.lineTo(IX + 28, cy - 7); ctx.stroke(); }
        else { ctx.strokeStyle = p.faint; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(IX + 18, cy, 16, 0, Math.PI * 2); ctx.stroke(); }
        ctx.font = `500 34px ${SANS}`; ctx.fillStyle = item.done ? p.soft : p.ink; ctx.textBaseline = 'middle'; ctx.fillText(item.line, IX + 58, cy + 1);
      });
      if (more > 0) { ctx.font = `600 28px ${SANS}`; ctx.fillStyle = p.faint; ctx.textBaseline = 'top'; ctx.fillText(`+${more} more`, IX + 58, y + 8 + list.length * rowH + 4); }
    } });
  }

  if (payload.text) {
    // Fill the remaining space with the quote, shrinking the font if needed.
    const used = blocks.reduce((sum, block) => sum + block.h, 0) + blocks.length * 20;
    const room = Math.max(180, avail - used - 10);
    let size = 44, lines: string[] = [], lh = 0;
    for (; size >= 28; size -= 2) { ctx.font = `italic 400 ${size}px ${SERIF}`; lh = size * 1.42; lines = wrap(ctx, payload.text, IW - 40, Math.max(2, Math.floor((room - 60) / lh))); if (lines.length * lh + 60 <= room || size <= 28) break; }
    blocks.push({ h: lines.length * lh + 70, draw: (y) => {
      ctx.fillStyle = p.accent; ctx.font = `800 120px ${SERIF}`; ctx.textBaseline = 'top'; ctx.globalAlpha = .55; ctx.fillText('“', IX - 6, y - 18); ctx.globalAlpha = 1;
      ctx.fillStyle = p.dark ? 'rgba(255,255,255,.18)' : 'rgba(120,53,15,.18)'; ctx.fillRect(IX, y + 70, 4, lines.length * lh - 10);
      ctx.font = `italic 400 ${size}px ${SERIF}`; ctx.fillStyle = p.ink; ctx.textBaseline = 'top';
      lines.forEach((line, i) => ctx.fillText(line, IX + 32, y + 66 + i * lh));
    } });
  }

  // Place blocks: if they overflow, drop the gap; otherwise centre with breathing room.
  const total = blocks.reduce((sum, block) => sum + block.h, 0);
  const gap = blocks.length > 1 ? Math.max(18, Math.min(52, (avail - total) / (blocks.length + 1))) : 0;
  const content = total + gap * (blocks.length - 1);
  let y = top + Math.max(0, (avail - content) / (H > 1500 ? 2 : 2.4));
  for (const block of blocks) { ctx.save(); block.draw(y); ctx.restore(); y += block.h + gap; }

  // Footer: name · date and site
  const fy = py + ph - 92;
  ctx.fillStyle = p.line; ctx.fillRect(IX, fy - 34, IW, 2);
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${SANS}`; ctx.fillStyle = p.ink;
  const who = options.name?.trim();
  const left = who ? who : 'Life OS';
  ctx.fillText(wrap(ctx, left, IW * .55, 1)[0] ?? '', IX, fy + 4);
  ctx.font = `500 26px ${SANS}`; ctx.fillStyle = p.faint; ctx.textAlign = 'right';
  ctx.fillText(options.date ?? new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }), IX + IW, fy + 4);
  ctx.textAlign = 'left';
  ctx.font = `600 22px ${SANS}`; ctx.fillStyle = p.faint;
  ctx.textAlign = 'center'; ctx.fillText('Made with Life OS', W / 2, H - M / 2 - 2); ctx.textAlign = 'left';

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create image'))), 'image/png'));
}
