import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SHARE_ST } from '../data/storyCopy';
import { drawSpread, SPREAD_MAX, shareCanvas, downloadCanvas, canShareImage } from '../lib/shareCard';
import { spreadHeadlines, randomIndex } from '../lib/spreadCopy';

const MAX = SPREAD_MAX;
const slug = (s) => String(s || '').replace(/[^a-z0-9-]+/gi, '-').toLowerCase();

// The landscape post builder: pick up to three of the reveal's cards and get
// them dealt beside a headline in one 4:3 image, the total on top. Same modal shape as
// the share sheet (focus trapped, Escape closes, focus returns), and like it
// the image is only ever drawn in this browser.
export default function SpreadSheet({ cards, meta, onClose }) {
  const [picked, setPicked] = useState(() => cards.slice(0, Math.min(MAX, cards.length)).map((c) => c.key));
  // The headlines true for this year; the post opens on one at random and
  // the visitor can pick another.
  const heads = useMemo(() => spreadHeadlines(meta.facts || {}, { fy: meta.fy, name: meta.name }), [meta]);
  const [head, setHead] = useState(() => randomIndex(heads.length));
  const headline = heads[head] || heads[0];
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState('');
  const canvasRef = useRef(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const urlRef = useRef('');
  const canNativeShare = useMemo(() => canShareImage(), []);
  const S = SHARE_ST.spread;

  // The picks keep the reveal's own order, whatever order they were tapped in.
  const picks = useMemo(() => cards.filter((c) => picked.includes(c.key)), [cards, picked]);
  const sig = picks.map((c) => c.key).join('|');

  useEffect(() => {
    let alive = true;
    setBusy(true);
    setStatus('');
    (async () => {
      let canvas;
      try { canvas = await drawSpread(picks, { ...meta, headline }); }
      catch { if (alive) setBusy(false); return; }
      if (!alive) return;
      canvasRef.current = canvas;
      canvas.toBlob((blob) => {
        if (!alive || !blob) { if (alive) setBusy(false); return; }
        const objUrl = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = objUrl;
        setUrl(objUrl);
        setBusy(false);
      }, 'image/png');
    })();
    return () => { alive = false; };
    // picks is rebuilt every render; its keys are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, meta, head]);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(dialogRef.current.querySelectorAll('button, [href], [tabindex]'))
        .filter((el) => !el.disabled && el.getAttribute('tabindex') !== '-1');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!dialogRef.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      if (opener && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    };
  }, [onClose]);

  const toggle = (key) => setPicked((p) => {
    if (p.includes(key)) return p.length > 1 ? p.filter((k) => k !== key) : p;
    return p.length >= MAX ? p : [...p, key];
  });
  const full = picked.length >= MAX;

  const filename = () => 'year-in-carbon-landscape-' + slug(meta.fy) + '.png';
  const onShare = async () => {
    if (!canvasRef.current || busy) return;
    setStatus('');
    const result = await shareCanvas(canvasRef.current, filename(), SHARE_ST.shareText);
    if (result === 'shared') setStatus(SHARE_ST.sheet.shared);
    else if (result === 'saved') setStatus(SHARE_ST.sheet.saved);
  };
  const onSave = async () => {
    if (!canvasRef.current || busy) return;
    setStatus('');
    const ok = await downloadCanvas(canvasRef.current, filename());
    if (ok) setStatus(SHARE_ST.sheet.saved);
  };

  // Portalled to the body: rendered inside a moment, the sheet would sit
  // in that moment's stacking context, under the story's fixed chrome.
  return createPortal(
    <div className="st-sheet-scrim" onClick={onClose}>
      <div
        className="st-sheet st-spread"
        role="dialog"
        aria-modal="true"
        aria-label={S.title}
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="st-sheet-head">
          <div>
            <div className="st-sheet-title">{S.title}</div>
            <p className="st-sheet-sub">{S.sub}</p>
          </div>
          <button type="button" className="st-sheet-x" aria-label={SHARE_ST.sheet.close} onClick={onClose} ref={closeRef}>×</button>
        </div>

        <p className="st-spread-k" id="st-spread-cards">{S.pickLabel}</p>
        <div className="st-sheet-tabs" role="group" aria-labelledby="st-spread-cards">
          {cards.map((c) => {
            const on = picked.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                className={'st-sheet-tab' + (on ? ' on' : '')}
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => toggle(c.key)}
              >
                {on ? '✓ ' : '+ '}{c.label}
              </button>
            );
          })}
        </div>
        {full && cards.length > MAX && <p className="st-sheet-fmtnote st-spread-limit">{S.limit}</p>}

        <p className="st-spread-k" id="st-spread-head">{S.pickLabelHead}</p>
        <div className="st-sheet-tabs st-spread-heads" role="radiogroup" aria-labelledby="st-spread-head">
          {heads.map((h, i) => (
            <button
              key={h.join(' ')}
              type="button"
              role="radio"
              aria-checked={i === head}
              className={'st-sheet-tab' + (i === head ? ' on' : '')}
              onClick={() => setHead(i)}
            >
              {h.join(' ')}
            </button>
          ))}
        </div>

        <div className="st-sheet-preview st-sheet-linkedin">
          {url && <img src={url} alt={S.previewAlt} />}
          {busy && <span className="st-sheet-loading">{SHARE_ST.sheet.rendering}</span>}
        </div>
        <p className="st-sheet-fmtnote">{S.note}</p>

        <div className="st-sheet-actions">
          <button type="button" className="btn btn-primary fp-btn" onClick={onShare} disabled={busy}>
            {SHARE_ST.sheet.share} ↗
          </button>
          <button type="button" className="st-sheet-save" onClick={onSave} disabled={busy}>
            {SHARE_ST.sheet.save} ⤓
          </button>
        </div>
        <p className="st-sheet-hint">{canNativeShare ? SHARE_ST.sheet.shareHint : SHARE_ST.sheet.saveHint}</p>
        <span className="sr-only" role="status">{status}</span>
      </div>
    </div>,
    document.body,
  );
}
