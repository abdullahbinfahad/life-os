import { Check, ChevronDown, Copy, Download, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './ui';
import { translate as tr } from '../lib/locales';
import { useStore } from '../lib/store';
import { cx } from '../lib/utils';
import { playFeedback } from '../lib/sounds';
import { canvasToBlob, renderShareCard, SHARE_FORMATS, SHARE_THEMES, shareText, type ShareFormat, type SharePayload, type ShareTheme } from '../lib/share';
import './ShareSheet.css';

const PREF_KEY = 'lifeos:share-style';

function loadPrefs(): { theme?: ShareTheme; format?: ShareFormat; showName?: boolean } {
  try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch { return {}; }
}

/** The share sheet: a premium image card of whatever is being shared, plus Share / Save / Copy. */
export default function ShareSheet({ payload, onClose }: { payload: SharePayload; onClose: () => void }) {
  const name = useStore((state) => state.settings.name);
  const saved = useMemo(loadPrefs, []);
  const [theme, setTheme] = useState<ShareTheme>(payload.theme ?? saved.theme ?? 'aurora');
  const [format, setFormat] = useState<ShareFormat>(payload.format ?? saved.format ?? 'portrait');
  const [showName, setShowName] = useState(saved.showName ?? true);
  const [title, setTitle] = useState(payload.title);
  const [text, setText] = useState(payload.text ?? '');
  const [editing, setEditing] = useState(Boolean(payload.edit));
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState<'' | 'share' | 'save' | 'copy'>('');
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const card: SharePayload = useMemo(() => ({ ...payload, title: title.trim() || payload.title, text: text.trim() ? text : undefined }), [payload, title, text]);

  useEffect(() => { try { localStorage.setItem(PREF_KEY, JSON.stringify({ theme, format, showName })); } catch { /* ignore */ } }, [theme, format, showName]);

  useEffect(() => {
    let alive = true; let url = '';
    const timer = window.setTimeout(() => {
      void renderShareCard(card, { theme, format, name: showName ? name : '' }).then(async (canvas) => {
        if (!alive) return;
        canvasRef.current = canvas;
        const blob = await canvasToBlob(canvas);
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setPreview((old) => { if (old) URL.revokeObjectURL(old); return url; });
      }).catch(() => setStatus(tr('Could not draw the card on this device.')));
    }, 120);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [card, theme, format, showName, name]);

  useEffect(() => () => { setPreview((old) => { if (old) URL.revokeObjectURL(old); return ''; }); }, []);

  const fileName = `lifeos-${(card.kind || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.png`;
  const getFile = async () => {
    const canvas = canvasRef.current ?? await renderShareCard(card, { theme, format, name: showName ? name : '' });
    return new File([await canvasToBlob(canvas)], fileName, { type: 'image/png' });
  };
  const download = async () => {
    const file = await getFile();
    const url = URL.createObjectURL(file);
    const link = document.createElement('a'); link.href = url; link.download = fileName; document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const share = async () => {
    setBusy('share'); setStatus('');
    try {
      const file = await getFile();
      // For invite cards, also put the link on the clipboard so an Instagram link
      // sticker is one paste away, and pass the URL so apps that accept it (WhatsApp,
      // Telegram, Messenger…) make the shared card tappable.
      if (card.invite && card.link) { try { await navigator.clipboard?.writeText(card.link); } catch { /* clipboard blocked */ } }
      const shareData: ShareData = card.invite && card.link
        ? { files: [file], title: card.title, text: shareText(card), url: card.link }
        : { files: [file], title: card.title, text: shareText(card) };
      if (navigator.canShare?.(shareData) || navigator.canShare?.({ files: [file] })) {
        try { await navigator.share(shareData); playFeedback('submit'); setStatus(tr(card.invite ? 'Shared — link copied for the sticker' : 'Shared')); return; }
        catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
      }
      await download(); setStatus(tr('Image saved — share it from your photos or downloads.'));
    } catch { setStatus(tr('Sharing is not available here. Try Save image.')); }
    finally { setBusy(''); }
  };
  const save = async () => { setBusy('save'); try { await download(); playFeedback('submit'); setStatus(tr('Image saved')); } catch { setStatus(tr('Could not save the image.')); } finally { setBusy(''); } };
  const copy = async () => {
    setBusy('copy');
    try { await navigator.clipboard.writeText(shareText(card)); playFeedback('submit'); setStatus(tr('Text copied')); }
    catch { setStatus(tr('Copy is not available here.')); }
    finally { setBusy(''); }
  };

  const ratio = SHARE_FORMATS.find((item) => item.id === format)!;
  return <Modal open onClose={onClose} title={tr('Share card')} wide>
    <div className="sh-wrap">
      <div className="sh-preview" style={{ aspectRatio: `${ratio.w} / ${ratio.h}`, ['--ratio' as string]: ratio.w / ratio.h }}>
        {preview ? <img src={preview} alt={tr('Share card preview')} /> : <div className="sh-skel" />}
      </div>
      <div className="sh-controls">
        <div className="sh-themes" role="radiogroup" aria-label={tr('Card style')}>
          {SHARE_THEMES.map((item) => <button key={item.id} type="button" role="radio" aria-checked={theme === item.id} title={tr(item.label)} aria-label={tr(item.label)} className={cx('sh-swatch', theme === item.id && 'is-on')} style={{ background: item.swatch }} onClick={() => setTheme(item.id)}>{theme === item.id && <Check size={14} />}</button>)}
        </div>
        <div className="sh-formats" role="radiogroup" aria-label={tr('Card size')}>
          {SHARE_FORMATS.map((item) => <button key={item.id} type="button" role="radio" aria-checked={format === item.id} className={cx('sh-format', format === item.id && 'is-on')} onClick={() => setFormat(item.id)}><i style={{ aspectRatio: `${item.w} / ${item.h}` }} />{tr(item.label)}</button>)}
        </div>
        <button type="button" className="sh-edit-toggle" aria-expanded={editing} onClick={() => setEditing((value) => !value)}>{tr('Edit text')}<ChevronDown size={14} className={cx('transition-transform', editing && 'rotate-180')} /></button>
        {editing && <div className="sh-edit">
          <label><span>{tr('Title')}</span><input className="input" value={title} maxLength={140} onChange={(event) => setTitle(event.target.value)} /></label>
          <label><span>{tr('Message')}</span><textarea className="input min-h-24" value={text} maxLength={900} placeholder={tr('Add a note, a quote or anything you want to say…')} onChange={(event) => setText(event.target.value)} /></label>
          <label className="sh-check"><input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} />{tr('Show my name')}{name ? ` (${name})` : ''}</label>
        </div>}
        {status && <p className="sh-status" role="status">{status}</p>}
        <div className="sh-actions">
          <button type="button" className="btn-primary sh-main" disabled={!!busy} onClick={() => void share()}><Share2 size={17} />{busy === 'share' ? tr('Preparing…') : tr('Share')}</button>
          <button type="button" className="btn-outline" disabled={!!busy} onClick={() => void save()} aria-label={tr('Save image')}><Download size={16} /><span>{tr('Save')}</span></button>
          <button type="button" className="btn-outline" disabled={!!busy} onClick={() => void copy()} aria-label={tr('Copy text')}><Copy size={16} /><span>{tr('Text')}</span></button>
        </div>
      </div>
    </div>
  </Modal>;
}
