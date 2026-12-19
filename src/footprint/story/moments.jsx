import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { canHover, prefersReducedMotion } from '../../utils/media';
import CopyButton from '../../components/CopyButton';
import Range from '../../components/Range';
import CarbonField, { SwarmDots, particleCount, swarmKgPerDot } from './CarbonField';
import { CountUp } from './CountUp';
import { fmtT, fmtRatio } from '../data/copy';
import { categoryShapes } from '../data/shapes';
import ShareSheet from './ShareSheet';
import SpreadSheet from './SpreadSheet';
import { renderShare } from '../lib/shareCard';
import { EQUIVALENCES, equivCount } from '../data/equivalences';
import { BUDGET_T } from '../data/characters';
import { sequencedCut } from '../lib/decisions';
import {
  COVER, YEAR, LOCKIN, TOTAL, EQUIV_ST, TRIPS_ST, TOP_ST,
  MONTHS_ST, BENCH_ST, GRID_ST, NEEDLE, OUTRO, SHARE_ST, fill, countWord,
} from '../data/storyCopy';

// The reveal reads like a year-end music recap: a dark screen per moment, one
// statement in the wide face, one big number, and nothing a reader has to
// study. Each moment stands on its own colour wash (see .st-glow in
// story.css), picked from the site's companions.

// Standard whileInView reveal. Under reduced motion the hidden state is the
// visible one, so nothing waits on a fade to be read.
const RM = prefersReducedMotion();
const rise = {
  hidden: RM ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.09, ease: [0.25, 1, 0.5, 1] },
  }),
};
const inView = { once: true, margin: '-15% 0px' };

// One full-screen moment: the section, its colour wash, and a centred column
// that reveals its children in turn.
function Moment({ id, tone, label, wide, children, className = '', innerRef }) {
  return (
    <section className={'st-moment ' + className} id={id} data-tone={tone} aria-label={label} ref={innerRef}>
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      <motion.div className={'st-col' + (wide ? ' st-col-wide' : '')} initial="hidden" whileInView="visible" viewport={inView}>
        {children}
      </motion.div>
    </section>
  );
}

const Kicker = ({ children, i = 0 }) => <motion.p className="st-k" variants={rise} custom={i}>{children}</motion.p>;
const Headline = ({ children, i = 1, xl = false }) => (
  <motion.h2 className={'st-h' + (xl ? ' st-h-xl' : '')} variants={rise} custom={i}>{children}</motion.h2>
);

const fmtCount = (v) => (v >= 20 ? Math.round(v).toLocaleString('en-AU') : String(Math.round(v * 10) / 10));

// Animates a number toward its latest value, for the live toys: the needle's
// rebuilt total and the equivalence counter. Reduced motion snaps.
function useAnimatedNumber(value) {
  const [disp, setDisp] = useState(value);
  const prevRef = useRef(value);
  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    if (prefersReducedMotion() || from === value) { setDisp(value); return undefined; }
    const controls = animate(from, value, {
      duration: 0.7,
      ease: [0.25, 1, 0.5, 1],
      onUpdate: (v) => setDisp(v),
    });
    return () => controls.stop();
  }, [value]);
  return disp;
}

// ---------------------------------------------------------------------------
// The shareable cards, by moment. Built once here so the per-screen share
// button and the outro gallery always offer the same card for a moment.
// ---------------------------------------------------------------------------
export function shareCardsFor(d, voice, character) {
  const top = d.ranked[0];
  const totalTitle = d.name ? d.name + '\u2019s {fy} in carbon' : SHARE_ST.cards.total[voice];
  const cards = [];
  // The character leads the gallery: it is the most identity-shaped card, the
  // one people actually post.
  if (character) {
    cards.push({
      key: 'character', kind: 'character', label: 'Your status', chapter: 'st-character',
      linkedIn: {
        id: character.id, title: SHARE_ST.cards.character[voice], fy: d.fy, name: character.name,
        tagline: character.tagline, stencil: character.stencil, hex: character.hex,
        total: fmtT(d.total), badge: character.badge,
      },
      data: {
        id: character.id, title: SHARE_ST.cards.character[voice], name: character.name, tagline: character.tagline,
        stencil: character.stencil, hex: character.hex, total: fmtT(d.total), badge: character.badge, axes: [],
      },
    });
  }
  cards.push({
    key: 'total', kind: 'total', label: 'The total', chapter: 'st-total',
    data: { title: totalTitle, total: fmtT(d.total), cats: d.ranked.map((c) => ({ label: c.label, t: c.t })) },
  });
  if (top) {
    cards.push({
      key: 'hotspot', kind: 'hotspot', label: 'Biggest source', chapter: 'st-top',
      data: { title: SHARE_ST.cards.hotspot[voice], rank: 1, label: top.label, t: fmtT(top.t), pct: top.pct, quip: top.quip },
    });
  }
  cards.push({
    key: 'bench', kind: 'bench', label: 'In context', chapter: 'st-bench',
    data: { title: SHARE_ST.cards.bench[voice], rows: d.bench.map((b) => ({ label: b.label, t: b.t, dim: !b.you })) },
  });
  if (d.needle.length) {
    cards.push({
      key: 'needle', kind: 'needle', label: 'Biggest cuts', chapter: 'st-needle',
      data: {
        title: SHARE_ST.cards.needle[voice],
        actions: d.needle.map((a) => ({ action: a.action, pct: a.pct, t: fmtT(a.reduction), cost: a.effortLabel })),
      },
    });
  }
  return cards;
}

// ---------------------------------------------------------------------------
// A shareable card in the outro gallery: the card itself is drawn up front as
// a thumbnail, so the gallery shows what you would be sharing instead of a
// row of identical buttons. Tapping it opens the share sheet.
// ---------------------------------------------------------------------------
// The gallery thumbnails render as stories, the format the reveal is shaped
// like; the sheet opens on the same format so the preview and the sheet agree.
const PREVIEW_FORMAT = 'story';

export function GalleryCard({ kind, data, fy, fyNote, linkedIn, label }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const boxRef = useRef(null);

  // Draw the preview once the card scrolls near the viewport; the canvas
  // render is not free and the outro holds several of these.
  useEffect(() => {
    let alive = true;
    let objUrl = '';
    const el = boxRef.current;
    const draw = async () => {
      let canvas;
      try { canvas = await renderShare(PREVIEW_FORMAT, kind, { ...data, fy, fyNote }); }
      catch { return; }
      if (!alive) return;
      canvas.toBlob((blob) => {
        if (!alive || !blob) return;
        objUrl = URL.createObjectURL(blob);
        setUrl(objUrl);
      }, 'image/png');
    };
    if (!el || !('IntersectionObserver' in window)) {
      draw();
    } else {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); draw(); }
      }, { rootMargin: '300px' });
      io.observe(el);
      return () => { alive = false; io.disconnect(); if (objUrl) URL.revokeObjectURL(objUrl); };
    }
    return () => { alive = false; if (objUrl) URL.revokeObjectURL(objUrl); };
    // Card data is frozen for the life of the outro; draw once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="st-gallery-card" ref={boxRef}>
      <button
        type="button"
        className="st-gallery-thumb"
        onClick={() => setOpen(true)}
        aria-label={label + ': ' + SHARE_ST.button}
      >
        {url
          ? <img src={url} alt="" />
          : <span className="st-gallery-loading">{SHARE_ST.sheet.rendering}</span>}
      </button>
      <span className="st-gallery-label">{label}</span>
      <button type="button" className="st-share" onClick={() => setOpen(true)}>
        <span aria-hidden="true">↗</span> {SHARE_ST.button}
      </button>
      {open && (
        <ShareSheet kind={kind} data={{ ...data, fy, fyNote }} linkedIn={linkedIn} initialFormat={PREVIEW_FORMAT} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}


// ---------------------------------------------------------------------------
// Cover. The audited year is already alive as a field of particles behind the
// words; the number itself waits for the reveal.
// ---------------------------------------------------------------------------
// What one dot on the cover weighs on this screen, read from the same count
// the field draws, so the legend never claims a weight the dots do not have.
const kgPerDot = (total) => {
  const small = typeof window !== 'undefined' && window.innerWidth < 700;
  return swarmKgPerDot(total, small);
};

export function Cover({ d, voice, onStart, reduced, gated, onSeeExample }) {
  const name = voice === 'own' && d.name ? ', ' + d.name : '';
  // The front door: a visitor without an audit starts their own, and my
  // year plays only if they ask for it. The field behind is decoration here,
  // so it carries no legend.
  if (gated) {
    const G = COVER.gate;
    return (
      <section className="st-moment st-cover st-cover-gate" id="st-cover" data-tone="mix" aria-label="Opening">
        <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
        <CarbonField
          mode="swarm"
          total={d.total}
          categories={d.ranked.map((c) => ({ id: c.id, hex: c.hex, share: c.t }))}
          alpha={0.5}
          className="st-field st-cover-field"
        />
        <motion.div className="st-col" initial="hidden" animate="visible">
          <motion.p className="st-brand" variants={rise}>{fill(COVER.brand, { fy: d.fy })}</motion.p>
          <motion.h1 className="st-h st-h-xl" variants={rise} custom={1}>{G.h1}</motion.h1>
          <motion.p className="st-p" variants={rise} custom={2}>{G.sub}</motion.p>
          <motion.div className="st-actions st-gate-actions" variants={rise} custom={3}>
            <button type="button" className="st-pill" onClick={onStart}>{G.start} →</button>
            <button type="button" className="st-gate-example" onClick={onSeeExample}>{G.example}</button>
          </motion.div>
        </motion.div>
      </section>
    );
  }
  return (
    <section className="st-moment st-cover" id="st-cover" data-tone="mix" aria-label="Opening">
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      {/* Without WebGL the still disc stands in, drawn at the same count, so
          the legend below stays true. Under reduced motion there is neither
          field nor legend: the cover keeps its words clear. */}
      <CarbonField
        mode="swarm"
        total={d.total}
        categories={d.ranked.map((c) => ({ id: c.id, hex: c.hex, share: c.t }))}
        alpha={0.5}
        className="st-field st-cover-field"
        fallback={reduced ? null : (
          <SwarmDots
            categories={d.ranked.map((c) => ({ hex: c.hex, share: c.t }))}
            count={particleCount(d.total, 'swarm', typeof window !== 'undefined' && window.innerWidth < 700)}
            className="st-cover-static"
          />
        )}
      />
      <motion.div className="st-col" initial="hidden" animate="visible">
        <motion.p className="st-brand" variants={rise}>{fill(COVER.brand, { fy: d.fy })}</motion.p>
        {d.fyNote && (
          <motion.p className="st-foot st-cover-est" variants={rise}>{d.fyNote.charAt(0).toUpperCase() + d.fyNote.slice(1)}</motion.p>
        )}
        <motion.h1 className="st-h st-h-xl" variants={rise} custom={1}>{COVER.h1[voice]}{name}</motion.h1>
        <motion.p className="st-p" variants={rise} custom={2}>{COVER.sub[voice]}</motion.p>
        {voice === 'example' && (
          <motion.div className="st-actions" variants={rise} custom={3}>
            <button type="button" className="st-pill" onClick={onStart}>{COVER.start} →</button>
          </motion.div>
        )}
        {/* The legend for the field behind the words; no field, no legend. */}
        {!reduced && (
          <motion.p className="st-foot st-cover-note" variants={rise} custom={4}>
            <span className="st-cover-dot" aria-hidden="true" />{fill(COVER.startNote, { kg: kgPerDot(d.total) })}
          </motion.p>
        )}
      </motion.div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The year: one big physical tally, a couple of small ones, and the log itself
// drifting past underneath as texture.
// ---------------------------------------------------------------------------
export function YearTicker({ d, voice, reduced }) {
  const rows = [[], []];
  d.tickerEntries.forEach((e, i) => rows[i % 2].push(e));
  const [lead, ...rest] = d.tallies;
  return (
    <Moment id="st-year" tone="indigo" label="The year in entries" className="st-year">
      <Headline i={0}>{YEAR.headline[voice]}</Headline>
      {lead && (
        <motion.div className="st-tally-lead" variants={rise} custom={1}>
          <span className="st-big"><CountUp value={lead.v} decimals={0} duration={1.2} /></span>
          <span className="st-big-unit">{YEAR.tallies[lead.id]}</span>
          {lead.id === 'kmFlown' && d.planetX >= 1 && (
            <span className="st-p st-tally-sub">{fill(YEAR.tallies.planet, { x: d.planetX.toFixed(1) })}</span>
          )}
        </motion.div>
      )}
      {rest.length > 0 && (
        <motion.div className="st-tallies" variants={rise} custom={2}>
          {rest.map((t) => (
            <div className="st-tally" key={t.id}>
              <span className="st-tally-v">{t.v.toLocaleString('en-AU')}</span>
              <span className="st-tally-l">{YEAR.tallies[t.id]}</span>
            </div>
          ))}
        </motion.div>
      )}
      <div className={'st-ticker' + (reduced ? ' still' : '')} role="img" aria-label={YEAR.tickerAria}>
        {rows.map((row, ri) => (
          <div className={'st-ticker-row st-drift-' + ri} key={ri}>
            {/* Doubled, so the drift loops without a seam. */}
            {[...row, ...row].map((e, i) => (
              <span className="st-tick-chip" key={i} aria-hidden={i >= row.length ? 'true' : undefined}>
                <span className="st-dot" style={{ background: e.hex }} aria-hidden="true" />
                {e.label} · <strong>{fmtT(e.t, 2)} t</strong>
              </span>
            ))}
          </div>
        ))}
      </div>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// The lock-in (own voice only): call the number before it lands. Locked means
// locked; the verdict waits on the total.
// ---------------------------------------------------------------------------
const GUESS_MIN = 0.5;
const GUESS_MAX = 40;

export function LockIn({ goTo, guess, setGuess, locked, onLock, onSkip, marks = [], lastYear }) {
  // Marks alternate between two rows by value, so close neighbours (the
  // 2.5 t line and the world average) never print over each other.
  const placed = [...marks]
    .filter((m) => m.t >= GUESS_MIN && m.t <= GUESS_MAX)
    .sort((a, b) => a.t - b.t)
    .map((m, i) => ({ ...m, row: i % 2, left: ((m.t - GUESS_MIN) / (GUESS_MAX - GUESS_MIN)) * 100 }));
  const marksText = placed.length
    ? fill(LOCKIN.marksAria, { list: placed.map((m) => m.label + ' ' + fmtT(m.t) + ' t').join(', ') })
    : '';
  return (
    <Moment id="st-lockin" tone="berry" label="Your guess" className="st-lockin">
      <Headline i={0}>{LOCKIN.headline}</Headline>
      <motion.p className="st-p" variants={rise} custom={1}>{LOCKIN.sub}</motion.p>
      {lastYear && (
        <motion.p className="st-p st-strong" variants={rise} custom={1.5}>
          {fill(LOCKIN.lastYear, { g: fmtT(lastYear.guess), t: fmtT(lastYear.total) })}
        </motion.p>
      )}
      <motion.div className="st-guess-box" variants={rise} custom={2}>
        <div className="st-big st-guess-num" aria-hidden="true">{fmtT(guess)}<span className="st-big-unit"> {LOCKIN.unit}</span></div>
        <Range
          className="st-slider"
          min={GUESS_MIN} max={GUESS_MAX} step={0.5} value={guess}
          aria-label={LOCKIN.sliderLabel}
          aria-valuetext={fmtT(guess) + ' tonnes'}
          aria-describedby={marksText ? 'st-guess-marks-desc' : undefined}
          disabled={locked}
          onChange={(e) => setGuess(Number(e.target.value))}
        />
        {placed.length > 0 && (
          <>
            <div className="st-guess-marks" aria-hidden="true">
              <div className="st-guess-marks-in">
                {placed.map((m) => (
                  <span key={m.id} className={'st-guess-mark r' + m.row} style={{ left: m.left + '%' }}>
                    <i /><span><b>{m.label}</b> {fmtT(m.t)}</span>
                  </span>
                ))}
              </div>
            </div>
            <span id="st-guess-marks-desc" className="sr-only">{marksText}</span>
          </>
        )}
        <div className="st-actions">
          {locked ? (
            <>
              <p className="st-p st-strong" role="status">{fill(LOCKIN.locked, { g: fmtT(guess) })}</p>
              <button type="button" className="st-pill" onClick={() => goTo('st-total')}>{LOCKIN.cta} ↓</button>
            </>
          ) : (
            <>
              <button type="button" className="st-pill" onClick={onLock}>{LOCKIN.lock}</button>
              <button type="button" className="st-quiet" onClick={() => { onSkip(); goTo('st-total'); }}>{LOCKIN.skip}</button>
            </>
          )}
        </div>
      </motion.div>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// The total: the number answers "what was it?" on arrival. The particle field
// stands beside it on a wide screen and under it on a phone. Tapping a
// category pulls its share of the particles into that category's silhouette.
// ---------------------------------------------------------------------------
export function TotalReveal({ d, voice, guess, reduced }) {
  // One everyday anchor in the same breath as the number: the familiar
  // domestic return, from the same table the equivalences moment counts with.
  const anchorEq = EQUIVALENCES.find((e) => e.id === 'flight');
  const anchorN = anchorEq ? (d.total * 1000) / anchorEq.kg : 0;
  const anchorLine = anchorEq && anchorN >= 1
    ? fill(TOTAL.anchor, { n: fmtCount(anchorN), unit: anchorN >= 1.5 ? anchorEq.unit[1] : anchorEq.unit[0] })
    : null;
  // The guess, settled: under, over, or close enough to brag about.
  let guessLine = null;
  if (guess != null && d.total > 0.005) {
    const diff = guess - d.total;
    const offPct = Math.abs(diff) / d.total;
    guessLine = offPct <= 0.1
      ? fill(TOTAL.guess.close, { g: fmtT(guess), pct: Math.max(1, Math.round(offPct * 100)) })
      : diff < 0
        ? fill(TOTAL.guess.under, { g: fmtT(guess), d: fmtT(-diff) })
        : fill(TOTAL.guess.over, { g: fmtT(guess), d: fmtT(diff) });
  }
  // Pinned (clicked) and hover/focus previews are separate states, so a tap
  // pins, a second tap unpins, and mouse traversal only previews.
  const [pinnedCat, setPinnedCat] = useState(null);
  const [hoverCat, setHoverCat] = useState(null);
  const focusCat = pinnedCat ?? hoverCat;
  const focusName = focusCat ? (d.ranked.find((c) => c.id === focusCat) || {}) : null;
  // Set once, as the figure lands: the palette fans out from it like light
  // through a prism and folds back while it counts (.st-mr in story.css).
  // Never set under reduced motion.
  const [landed, setLanded] = useState(false);

  return (
    <section className="st-moment st-total" id="st-total" data-tone="lime" aria-label="The total">
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      <div className="st-total-grid">
        <motion.div className="st-total-copy" initial="hidden" whileInView="visible" viewport={inView}>
          <Kicker>{fill(TOTAL.kicker[voice], { fy: d.fy })}</Kicker>
          <motion.div
            className={'st-big st-total-num' + (landed ? ' st-mr' : '')}
            initial={reduced ? false : { scale: 0.7, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, margin: '-20% 0px' }}
            onViewportEnter={() => { if (!reduced) setLanded(true); }}
            transition={{ type: 'spring', stiffness: 90, damping: 18, mass: 0.7 }}
          >
            {reduced ? fmtT(d.total, 1) : <CountUp value={d.total} decimals={1} duration={1.4} />}
          </motion.div>
          <motion.p className="st-big-unit" variants={rise} custom={1}>{TOTAL.unit}</motion.p>
          {anchorLine && <motion.p className="st-p st-strong" variants={rise} custom={2}>{anchorLine}</motion.p>}
          <motion.p className="st-p" variants={rise} custom={2}>{d.total > BUDGET_T ? TOTAL.verdict.over : TOTAL.verdict.within}</motion.p>
          {guessLine && <motion.p className="st-p st-verdict" variants={rise} custom={3}>{guessLine}</motion.p>}
          <motion.p className="st-foot" variants={rise} custom={4}>{TOTAL.eNote}</motion.p>
        </motion.div>
        <div className="st-total-stage">
          <div className="st-total-fieldbox">
            <CarbonField
              mode="swarm"
              total={d.total}
              categories={d.ranked.map((c) => ({ id: c.id, hex: c.hex, share: c.t }))}
              focus={focusCat}
              shapes={categoryShapes(d.dietType)}
              className="st-field"
            />
          </div>
          <p className="st-cat-hint" aria-hidden="true">
            {focusName ? `${focusName.label}: ${fmtT(focusName.t)} t, ${focusName.pct}%` : TOTAL.chipsHint}
          </p>
          <div className="st-cat-chips" role="group" aria-label={TOTAL.chipsLabel}>
            {d.ranked.map((c) => (
              <button
                key={c.id}
                type="button"
                className={'st-cat-chip' + (focusCat === c.id ? ' on' : '')}
                aria-pressed={pinnedCat === c.id}
                onPointerEnter={() => { if (canHover()) setHoverCat(c.id); }}
                onPointerLeave={() => { if (canHover()) setHoverCat((f) => (f === c.id ? null : f)); }}
                onFocus={(e) => { if (e.target.matches(':focus-visible')) setHoverCat(c.id); }}
                onBlur={() => setHoverCat((f) => (f === c.id ? null : f))}
                onClick={() => setPinnedCat((f) => (f === c.id ? null : c.id))}
              >
                <span className="st-dot" style={{ background: c.hex }} aria-hidden="true" />
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// In context: the home-country average as the one big figure, the 2.5 t line
// in a sentence, four bars, and the day the year's 2.5 t ran out.
// ---------------------------------------------------------------------------
export function Bench({ d, voice }) {
  const max = Math.max(...d.bench.map((b) => b.t));
  const budget = d.bench.find((b) => b.id === 'budget');
  const r = budget && budget.t > 0 ? fmtRatio(d.total, budget.t) : null;
  const under = budget && d.total < budget.t;
  return (
    <Moment id="st-bench" tone="amber" label="Context and benchmarks" className="st-bench">
      {r && (
        <>
          <motion.div className="st-big" variants={rise} custom={0}>{r.v}{r.unit}</motion.div>
          <Headline i={1}>{under ? BENCH_ST.lead.under : BENCH_ST.lead.over}</Headline>
          <motion.p className="st-p st-strong" variants={rise} custom={2}>{BENCH_ST.shareLine}</motion.p>
        </>
      )}
      <motion.div className="st-bars" variants={rise} custom={3}>
        {d.bench.map((b, i) => (
          <div className={'st-bar-row' + (b.you ? ' you' : '')} key={b.id}>
            <span className="st-bar-name">{b.label}</span>
            <span className="st-bar-track" aria-hidden="true">
              <motion.span
                className="st-bar-fill"
                variants={{
                  hidden: { scaleX: RM ? 1 : 0 },
                  visible: { scaleX: 1, transition: { duration: 0.7, delay: 0.3 + i * 0.1, ease: [0.25, 1, 0.5, 1] } },
                }}
                style={{ width: `${Math.max(1.5, (b.t / max) * 100)}%` }}
              />
            </span>
            <span className="st-bar-val">{fmtT(b.t)} t</span>
          </div>
        ))}
      </motion.div>
      {d.overshoot && (
        <motion.p className="st-p st-strong st-overshoot" variants={rise} custom={4}>
          {d.overshoot.within
            ? BENCH_ST.overshoot.within[voice]
            : fill(BENCH_ST.overshoot.line[voice], { date: d.overshoot.date })}
        </motion.p>
      )}
      <motion.p className="st-foot" variants={rise} custom={5}>{BENCH_ST.note}</motion.p>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// In real things: the same total counted out in something a person chooses.
// Pick a unit and the counter re-rolls. Factors and assumptions live in
// data/equivalences.js and on the method page; nothing here changes a number.
// ---------------------------------------------------------------------------
export function Equivalences({ d }) {
  const [sel, setSel] = useState(EQUIVALENCES[0].id);
  const eq = EQUIVALENCES.find((e) => e.id === sel) || EQUIVALENCES[0];
  const { count } = useMemo(() => equivCount(d.total, eq), [d.total, eq]);
  const disp = useAnimatedNumber(count);
  const unit = count >= 1.5 ? eq.unit[1] : eq.unit[0];

  let cadLine = EQUIV_ST.cadence.year;
  if (eq.cadence !== 'year') {
    const n = eq.cadence === 'day' ? count / 365 : count / 52;
    cadLine = fill(EQUIV_ST.cadence[eq.cadence], { n: fmtCount(n) });
  }

  return (
    <Moment id="st-equiv" tone="lime" label="The total in everyday things" className="st-equiv">
      <Kicker>{EQUIV_ST.kicker}</Kicker>
      <motion.div className="st-eq-readout" variants={rise} custom={1} role="status">
        <span className="st-big" style={{ '--chars': Math.max(4, fmtCount(count).length) }}>{fmtCount(disp)}</span>
        <span className="st-h st-eq-unit">{unit}</span>
      </motion.div>
      <motion.p className="st-p st-strong" variants={rise} custom={2}>{cadLine}</motion.p>
      <motion.div className="st-chips" role="group" aria-label={EQUIV_ST.chipsLabel} variants={rise} custom={3}>
        {EQUIVALENCES.map((e) => (
          <button
            key={e.id} type="button"
            className={'st-chip' + (sel === e.id ? ' on' : '')}
            aria-pressed={sel === e.id}
            onClick={() => setSel(e.id)}
          >
            {e.label}
          </button>
        ))}
      </motion.div>
      <motion.p className="st-foot" variants={rise} custom={4}>{eq.basis}</motion.p>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// Trips: how much of the year a handful of bookings decided. Numbers from
// lib/decisions.js; skipped when nothing was flown.
// ---------------------------------------------------------------------------
export function Trips({ d, voice }) {
  const tr = d.trips;
  if (!tr) return null;
  const total = Math.max(d.total, 0.001);
  const tripPct = Math.min(100, (tr.tripT / total) * 100);
  const word = tr.count === 1 ? TRIPS_ST.tripWord[0] : TRIPS_ST.tripWord[1];
  return (
    <Moment id="st-trips" tone="berry" label="Trips" className="st-trips">
      <Headline i={0} xl>
        {fill(TRIPS_ST.headline[voice], { n: countWord(tr.count, true), trips: word, pct: tr.pct })}
      </Headline>
      <motion.div className="st-split" variants={rise} custom={1} role="img"
        aria-label={fill(TRIPS_ST.barAria, { trip: fmtT(tr.tripT, 2), rest: fmtT(tr.restT, 2) })}>
        <span className="st-split-seg trips" style={{ flexGrow: Math.max(1, tripPct) }} />
        <span className="st-split-seg rest" style={{ flexGrow: Math.max(1, 100 - tripPct) }} />
      </motion.div>
      {/* Labels sit under the bar, not inside it: a thin segment would
          otherwise clip its own name on a phone. */}
      <motion.div className="st-split-legend" variants={rise} custom={1.5} aria-hidden="true">
        <span><i className="trips" />{TRIPS_ST.bar.trips} <b>{fmtT(tr.tripT)} t</b></span>
        <span><i className="rest" />{TRIPS_ST.bar.rest} <b>{fmtT(tr.restT)} t</b></span>
      </motion.div>
      <motion.p className="st-p" variants={rise} custom={2}>
        {fill(TRIPS_ST.sub[voice], { trip: fmtT(tr.tripT), rest: fmtT(tr.restT) })}
      </motion.p>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// Top sources, as a pack of trading cards: the biggest category on the front,
// the rest stacked behind. The pack is one button that flips to the next
// card; the ranked list under it carries the same figures for everyone,
// assistive tech included.
// ---------------------------------------------------------------------------
export function TopCards({ d, voice }) {
  const cards = d.ranked.slice(0, 5);
  const [front, setFront] = useState(0);
  if (!cards.length) return null;
  const strip = fill(TOP_ST.strip, { fy: d.fy });
  const flip = () => setFront((f) => (f + 1) % cards.length);
  // The card's name sizes to its longest word, so "Electricity" fits the same
  // card "Gas" does and no name ever breaks mid-word.
  const longest = (label) => Math.max(...label.split(/\s+/).map((w) => w.length));
  return (
    <Moment id="st-top" tone="indigo" label={TOP_ST.headline[voice]} className="st-top" wide>
      <Headline i={0}>{TOP_ST.headline[voice]}</Headline>
      <div className="st-top-stage">
      <motion.div className="st-pack-wrap" variants={rise} custom={1}>
        <div className="st-pack" aria-hidden="true">
          {cards.map((c, k) => {
            const pos = (k - front + cards.length) % cards.length;
            return (
              <div className="st-card" key={c.id} data-pos={Math.min(pos, 3)} style={{ '--c': c.hex, '--len': Math.max(4, longest(c.label)), zIndex: cards.length - pos }}>
                <div className="st-card-body">
                  <span className="st-card-rank">#{k + 1}</span>
                  <span className="st-card-name">{c.label}</span>
                  <span className="st-card-quip">{c.quip}</span>
                  <span className="st-card-stats">
                    <span><em>{TOP_ST.stats.t}</em><b>{fmtT(c.t)}</b></span>
                    <span><em>{TOP_ST.stats.pct}</em><b>{c.pct}%</b></span>
                  </span>
                </div>
                <div className="st-card-strip">
                  <span>{strip}</span>
                  <span>{fill(TOP_ST.rank, { n: k + 1 })}</span>
                </div>
              </div>
            );
          })}
        </div>
        {cards.length > 1 && (
          <button type="button" className="st-pack-btn" onClick={flip} aria-label={TOP_ST.flip} />
        )}
      </motion.div>
      <div className="st-top-side">
      {cards.length > 1 && <motion.p className="st-foot" variants={rise} custom={2}>{TOP_ST.hint}</motion.p>}
      <motion.ol className="st-toplist" variants={rise} custom={3} aria-label={TOP_ST.listLabel}>
        {cards.map((c, k) => (
          <li key={c.id} className={k === front ? 'on' : ''} aria-current={k === front ? 'true' : undefined}>
            <span className="st-toplist-n">{k + 1}</span>
            <span className="st-toplist-name">{c.label}</span>
            <span className="st-toplist-t">{fmtT(c.t)} t</span>
          </li>
        ))}
      </motion.ol>
      </div>
      </div>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// Worst month. Only when the months are real and one clearly spikes.
// ---------------------------------------------------------------------------
export function WorstMonth({ d, voice }) {
  if (!d.worst) return null;
  return (
    <Moment id="st-months" tone="berry" label="The worst month" className="st-months">
      <Kicker>{MONTHS_ST.kicker[voice]}</Kicker>
      <Headline i={1}>{d.worst.name}</Headline>
      <motion.p className="st-p st-strong" variants={rise} custom={2}>
        {fill(MONTHS_ST.line[voice], { t: fmtT(d.worst.total) })}
      </motion.p>
      <motion.div className="st-months-chart" variants={rise} custom={3} role="img"
        aria-label={fill(MONTHS_ST.chartAria, { name: d.worst.name, t: fmtT(d.worst.total) })}>
        {d.monthly.map((m, i) => (
          <div className="st-month-col" key={m.key}>
            <motion.span
              className={'st-month-bar' + (m.worst ? ' worst' : '')}
              initial={{ scaleY: RM ? 1 : 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={inView}
              transition={{ duration: 0.5, delay: 0.15 + i * 0.04, ease: [0.25, 1, 0.5, 1] }}
              style={{ height: `${Math.max(3, (m.total / d.worst.total) * 100)}%` }}
            />
            <span className="st-month-l" aria-hidden="true">{m.letter}</span>
          </div>
        ))}
      </motion.div>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// The grid swap. Renders only for a United States audit whose electricity
// line moves materially between the lightest state grid and the heaviest.
// The numbers are the visitor's own year with one line re-priced.
// ---------------------------------------------------------------------------
export function GridSwap({ d }) {
  const g = d.gridSwap;
  if (!g) return null;
  const max = Math.max(g.dirty.total, g.your.total, g.clean.total);
  const rows = [
    { key: 'clean', label: fill(GRID_ST.rows.clean, { name: g.clean.label }), total: g.clean.total },
    { key: 'here', label: fill(GRID_ST.rows.here, { name: g.your.label }), total: g.your.total, you: true },
    { key: 'dirty', label: fill(GRID_ST.rows.dirty, { name: g.dirty.label }), total: g.dirty.total },
  ];
  return (
    <Moment id="st-grid" tone="amber" label="Your grid" className="st-grid">
      <Headline i={0}>{GRID_ST.headline}</Headline>
      <motion.div className="st-big" variants={rise} custom={1}>
        <CountUp value={g.ratio} decimals={0} duration={1.2} />{GRID_ST.punchUnit}
      </motion.div>
      <motion.p className="st-p st-strong" variants={rise} custom={2}>{GRID_ST.punch}</motion.p>
      <motion.div className="st-bars" variants={rise} custom={3}>
        {rows.map((r, i) => (
          <div className={'st-bar-row' + (r.you ? ' you' : '')} key={r.key}>
            <span className="st-bar-name">{r.label}</span>
            <span className="st-bar-track" aria-hidden="true">
              <motion.span
                className="st-bar-fill"
                variants={{
                  hidden: { scaleX: RM ? 1 : 0 },
                  visible: { scaleX: 1, transition: { duration: 0.7, delay: 0.3 + i * 0.1, ease: [0.25, 1, 0.5, 1] } },
                }}
                style={{ width: `${Math.max(1.5, (r.total / max) * 100)}%` }}
              />
            </span>
            <span className="st-bar-val">{fmtT(r.total)} t</span>
          </div>
        ))}
      </motion.div>
      <motion.p className="st-p" variants={rise} custom={4}>{fill(GRID_ST.swing.line, { swing: fmtT(g.swing) })}</motion.p>
      <motion.p className="st-foot" variants={rise} custom={5}>{GRID_ST.note}</motion.p>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// The needle, as a live toy: the top cuts are switches. Flipping them
// re-prices the year through the same engine the pathway uses, in sequence,
// so overlapping levers compose instead of double counting; the figure on
// each card stays the true "this one alone" number.
// ---------------------------------------------------------------------------
export function Needle({ d, profile, agg, voice, onPlan }) {
  const [on, setOn] = useState(() => new Set());
  const reduction = useMemo(() => sequencedCut(profile, agg, [...on]), [profile, agg, on]);
  const newTotal = Math.max(0, agg.total - reduction);
  const disp = useAnimatedNumber(newTotal);
  const pct = agg.total > 0 ? Math.round((reduction / agg.total) * 100) : 0;
  const toggle = (id) => setOn((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  if (!d.needle.length) return null;
  return (
    <Moment id="st-needle" tone="lime" label="How to cut it down" className="st-needle" wide>
      <Headline i={0}>{voice === 'example' ? NEEDLE.headline : NEEDLE.headlineOwn}</Headline>
      <motion.div className="st-needle-live" variants={rise} custom={1} role="status">
        <span className="st-big">{fmtT(disp)}<span className="st-big-unit"> t</span></span>
        <span className="st-p st-strong">
          {on.size === 0 ? NEEDLE.live.none : fill(NEEDLE.live.cut, { cut: fmtT(reduction), pct })}
        </span>
      </motion.div>
      <div className="st-needle-cards">
        {d.needle.map((a, i) => {
          const isOn = on.has(a.id);
          return (
            <motion.button
              type="button"
              className={'st-needle-card' + (isOn ? ' on' : '')}
              key={a.id} variants={rise} custom={2 + i * 0.5}
              style={{ '--ac': a.hex }}
              aria-pressed={isOn}
              onClick={() => toggle(a.id)}
            >
              <span className="st-needle-pct">-{a.pct}%</span>
              <span className="st-needle-name">{a.action}</span>
              <span className="st-needle-meta">{fmtT(a.reduction)} {NEEDLE.perYear} · {a.effortLabel}</span>
              <span className="st-needle-state" aria-hidden="true">{isOn ? NEEDLE.live.on : NEEDLE.live.off}</span>
            </motion.button>
          );
        })}
      </div>
      {on.size > 1 && <p className="st-foot">{NEEDLE.live.note}</p>}
      {d.modeSwap && (
        <motion.p className="st-foot" variants={rise} custom={4}>
          {fill(NEEDLE.modeSwap[d.modeSwap.lead][voice] || NEEDLE.modeSwap[d.modeSwap.lead].own, {
            km: d.modeSwap.km.toLocaleString(),
            asIs: fmtT(d.modeSwap.asIs, 2),
            swapped: fmtT(d.modeSwap.swapped, 2),
          })}{' '}
          {fill(NEEDLE.modeSwap.tail, { x: d.modeSwap.ratio })}
        </motion.p>
      )}
      <motion.div className="st-actions" variants={rise} custom={5}>
        <button type="button" className="st-quiet" onClick={onPlan}>{NEEDLE.cta} ↓</button>
      </motion.div>
    </Moment>
  );
}

// ---------------------------------------------------------------------------
// Outro: the sign-off, then every shareable card in one swipeable row.
// ---------------------------------------------------------------------------
export function Outro({ d, voice, cards, onStart, onExplore, onReplay, onCopyLink, endRef }) {
  const [spread, setSpread] = useState(false);
  // What the landscape post's words can draw on: the facts that are true
  // for this year (lib/spreadCopy.js picks the words).
  const meta = useMemo(() => {
    const top = d.ranked[0];
    const status = (cards.find((c) => c.kind === 'character') || {}).data;
    return {
      fy: d.fy, fyNote: d.fyNote, name: voice === 'own' ? d.name : '', voice,
      facts: {
        total: d.total,
        top: top ? { id: top.id, label: top.label, pct: top.pct } : null,
        trips: d.trips ? { count: d.trips.count, pct: d.trips.pct } : null,
        overshootDate: d.overshoot && !d.overshoot.within ? d.overshoot.date : '',
        within: !!(d.overshoot && d.overshoot.within),
        status: status ? status.name : '',
      },
    };
  }, [d, voice, cards]);
  return (
    <section className="st-moment st-outro" id="st-outro" data-tone="mix" aria-label="Share">
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      <div ref={endRef} className="st-end-sentinel" aria-hidden="true" />
      <motion.div className="st-col st-col-wide" initial="hidden" whileInView="visible" viewport={inView}>
        <Headline i={0}>{OUTRO.headline}</Headline>
        <motion.p className="st-p" variants={rise} custom={1}>{OUTRO.sub[voice]}</motion.p>
        <motion.div className="st-gallery" variants={rise} custom={2} role="group" aria-label={OUTRO.galleryLabel}>
          {cards.map((c) => (
            <GalleryCard key={c.key} kind={c.kind} fy={d.fy} fyNote={d.fyNote} data={c.data} linkedIn={c.linkedIn} label={c.label} />
          ))}
        </motion.div>
        <motion.div className="st-actions" variants={rise} custom={2.5}>
          <button type="button" className="st-pill st-pill-ghost" onClick={() => setSpread(true)}>{SHARE_ST.spread.open}</button>
        </motion.div>
        {spread && <SpreadSheet cards={cards} meta={meta} onClose={() => setSpread(false)} />}
        <motion.div className="st-actions" variants={rise} custom={3}>
          {voice === 'example' && (
            <button type="button" className="st-pill" onClick={onStart}>{OUTRO.start} →</button>
          )}
          {onCopyLink && <CopyButton className="st-pill st-pill-ghost" onCopy={onCopyLink} label={SHARE_ST.copyLink} doneLabel={SHARE_ST.copyLinkDone} iconSize={16} />}
          <button type="button" className="st-quiet" onClick={onExplore}>{OUTRO.explore} ↓</button>
          <button type="button" className="st-quiet" onClick={onReplay}>{OUTRO.again}</button>
        </motion.div>
        {voice === 'example' && (
          <motion.p className="st-foot" variants={rise} custom={4}>
            {OUTRO.bridge.line} <a href="../work/">{OUTRO.bridge.cta} →</a>
          </motion.p>
        )}
      </motion.div>
    </section>
  );
}
