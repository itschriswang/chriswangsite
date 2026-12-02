import { useEffect, useMemo, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/media';
import { CATEGORIES, categoryById, countryOf } from '../data/factors';
import { gridSwapFor, modeSwapFor } from '../lib/swaps';
import { tripShare } from '../lib/decisions';
import { aggregate } from '../lib/engine';
import { forecastText } from '../lib/survey';
import { buildSeedProfile } from '../data/seedProfile';
import { BENCHMARKS, homeAverageFor } from '../data/benchmarks';
import { CHROME, CHAPTERS, CATEGORY_QUIPS, BENCH_ST, GUESS, LOCKIN, FORECAST_NOTE, fill } from '../data/storyCopy';
import { classifyCharacter } from '../data/characters';
import {
  Cover, YearTicker, LockIn, TotalReveal, Equivalences, Trips, TopCards,
  GridSwap, WorstMonth, Bench, Needle, Outro, shareCardsFor,
} from './moments';
import CharacterMoment from './CharacterMoment';
import ShareSheet from './ShareSheet';
import { Wordmark } from '../../components/Mark';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Distils the audit into the handful of numbers the story tells.
// The worked example's total, the one benchmark measured on exactly this
// calculator's boundary. Priced live, so a factor refresh moves it too.
let peerTotal = null;
const examplePeerTotal = () => {
  if (peerTotal == null) peerTotal = aggregate(buildSeedProfile()).total;
  return peerTotal;
};

function buildStoryData(profile, agg, macc, voice) {
  const ranked = CATEGORIES
    .map((c) => ({ ...c, t: agg.byCategory[c.id] || 0 }))
    .filter((c) => c.t > 0.005)
    .sort((a, b) => b.t - a.t)
    .map((c) => ({
      ...c,
      pct: agg.total > 0 ? Math.round((c.t / agg.total) * 100) : 0,
      quip: (CATEGORY_QUIPS[c.id] || CATEGORY_QUIPS.other)[voice],
    }));

  const tickerEntries = [...profile.entries]
    .filter((e) => e.tco2e > 0.001)
    .sort((a, b) => b.tco2e - a.tco2e)
    .slice(0, 24)
    .map((e) => ({ label: e.label, t: e.tco2e, hex: categoryById(e.category).hex }));

  const monthly = agg.months.map((key) => {
    const total = Object.values(agg.byMonth[key] || {}).reduce((s, v) => s + v, 0);
    return {
      key,
      total,
      letter: MONTH_NAMES[Number(key.split('-')[1]) - 1][0],
      worst: agg.worstMonth && key === agg.worstMonth.month && total > 0,
    };
  });
  // A "worst month" is only a story when the months are real and uneven.
  // Guided-audit entries sit on synthetic dates (structural meta.synthetic
  // tag, with a text fallback for older saves), so the moment is skipped
  // unless the worst month contains at least one genuinely dated entry and
  // clearly spikes above the mean.
  const synthetic = (e) => (e.meta && e.meta.synthetic)
    || (e.notes || '').includes('guided audit') || (e.label || '').includes('(onboarding)');
  const worstKey = agg.worstMonth ? agg.worstMonth.month : null;
  const worstMonthReal = worstKey && profile.entries.some(
    (e) => !synthetic(e) && e.date.slice(0, 7) === worstKey,
  );
  const meanMonth = agg.total / Math.max(1, agg.months.length);
  const monthsWorthTelling = worstMonthReal && agg.worstMonth.total > meanMonth * 1.35;
  const worst = monthsWorthTelling
    ? {
      name: MONTH_NAMES[Number(agg.worstMonth.month.split('-')[1]) - 1] + ' ' + agg.worstMonth.month.split('-')[0],
      total: agg.worstMonth.total,
    }
    : null;

  // The national row is the home country's own average (Australian, American
  // or New Zealand), so the comparison never reads someone else's country
  // back at them; its label rides the benchmark data.
  const homeAvg = homeAverageFor(countryOf(profile.settings));
  const bench = [
    { id: 'you', label: BENCH_ST.rows.you[voice], t: agg.total, you: true },
    { id: 'home', label: homeAvg.short, t: homeAvg.tco2e },
    { id: 'global', label: BENCH_ST.rows.global, t: BENCHMARKS.find((b) => b.id === 'global').tco2e },
    { id: 'budget', label: BENCH_ST.rows.budget, t: BENCHMARKS.find((b) => b.id === 'budget2030').tco2e },
  ];

  // Personal overshoot day: at this year's pace, the date the 2.5 t budget
  // ran out, counted from the start of the audit window.
  const budgetT = BENCHMARKS.find((b) => b.id === 'budget2030').tco2e;
  let overshoot = null;
  if (agg.total > budgetT) {
    const day = Math.max(1, Math.round(365 * (budgetT / agg.total)));
    const dt = new Date(profile.period.start + 'T00:00:00');
    dt.setDate(dt.getDate() + day - 1);
    overshoot = { day, date: dt.getDate() + ' ' + MONTH_NAMES[dt.getMonth()] + ' ' + dt.getFullYear() };
  } else if (agg.total > 0.005) {
    overshoot = { within: true };
  }

  // Physical tallies for the year moment. A count of ledger rows is an
  // artifact of how bills aggregate (41 lines could be one week of ordinary
  // spending), so the moment leads with quantities that mean something on
  // their own: kilometres flown, kilometres on the ground, energy through
  // the meter, parcels, nights, days of meals.
  const inWindow = profile.entries.filter((e) => e.date >= profile.period.start && e.date <= profile.period.end);
  const tally = (cat, f) => Math.round(inWindow.reduce((s, e) => s + (e.category === cat ? f(e.meta || {}) : 0), 0));
  const kmFlown = tally('flight', (m) => (m.km || 0) * (m.return ? 2 : 1));
  const tallies = [
    { id: 'kmFlown', v: kmFlown },
    { id: 'kmGround', v: tally('road', (m) => m.km || 0) },
    { id: 'kwh', v: tally('electricity', (m) => m.kwh || 0) },
    { id: 'parcels', v: tally('freight', (m) => m.parcels || 0) },
    { id: 'nights', v: tally('hotel', (m) => m.nights || 0) },
    { id: 'mealDays', v: tally('diet', (m) => m.days || 0) },
  ].filter((t) => t.v > 0).slice(0, 4);

  // The guess slider's bearings: the same benchmarks as the cards above it,
  // plus (for a visitor's own audit) the worked example's year.
  const country = countryOf(profile.settings);
  const peer = voice === 'own' ? { id: 'peer', label: GUESS.refs.find((r) => r.id === 'peer').label, t: examplePeerTotal() } : null;
  const marks = [
    { id: 'budget', label: LOCKIN.marks.budget, t: bench.find((b) => b.id === 'budget').t },
    { id: 'global', label: LOCKIN.marks.global, t: bench.find((b) => b.id === 'global').t },
    { id: 'home', label: LOCKIN.marks.home[country] || homeAvg.short, t: homeAvg.tco2e },
    ...(peer ? [{ id: 'peer', label: LOCKIN.marks.peer, t: peer.t }] : []),
  ];

  const gridSwap = gridSwapFor(profile, agg);
  const modeSwap = modeSwapFor(profile);

  const effortLabel = { low: 'Easy', med: 'Moderate', high: 'Harder' };
  // Three cards, never two ways of changing the same trip: options that
  // share a target keep only the larger, so the third card says something new.
  const targets = new Set();
  const needle = macc
    .filter((r) => r.applicable && r.reduction > 0.05)
    .sort((a, b) => b.reduction - a.reduction)
    .filter((r) => {
      if (!r.target) return true;
      if (targets.has(r.target)) return false;
      targets.add(r.target);
      return true;
    })
    .slice(0, 3)
    .map((r) => ({
      ...r,
      hex: categoryById(r.category).hex,
      effortLabel: effortLabel[r.effort] || 'Moderate',
      // Lead figure: the cut as a share of this year, capped so rounding can
      // never claim more than the whole.
      pct: agg.total > 0 ? Math.min(100, Math.round((r.reduction / agg.total) * 100)) : 0,
    }));

  return {
    fy: profile.period.label,
    // Set when the year was not over as the audit was built: "Nov and Dec
    // forecast". Printed wherever the year is named, share cards included.
    fyNote: forecastText(profile.period, true) ? fill(FORECAST_NOTE, { months: forecastText(profile.period, true) }) : '',
    name: (profile.settings && profile.settings.name || '').trim(),
    // Picks the diet silhouette (drumstick, fish or leaf) on the total moment.
    dietType: (profile.settings && profile.settings.dietType) || 'medMeat',
    total: agg.total,
    tallies,
    planetX: kmFlown / 40075, // mean equatorial circumference, km
    peer,
    marks,
    trips: tripShare(profile, agg),
    ranked,
    tickerEntries,
    monthly,
    worst,
    bench,
    overshoot,
    largest: agg.largest ? { label: agg.largest.label, t: agg.largest.tco2e } : null,
    gridSwap,
    modeSwap,
    needle,
  };
}

// Scroll to a moment AND move focus there, so a keyboard user's next Tab
// continues from the destination instead of yanking the page back.
export function goToMoment(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

// The progress bar: one segment per moment across the top, filled up to the
// one on screen. It is one stop in the tab order, not thirteen: the segment
// for the moment on screen takes focus, and the arrow keys walk the rest (a
// roving tabindex), so a keyboard user reaches the cover's call to action
// straight away.
function ProgressBar({ active, chapters }) {
  const [cursor, setCursor] = useState(null);
  const refs = useRef({});
  const current = cursor || active;
  const at = chapters.findIndex((c) => c.id === active);
  const onKeyDown = (e) => {
    const ids = chapters.map((c) => c.id);
    const i = Math.max(0, ids.indexOf(current));
    let j = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = Math.min(ids.length - 1, i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = ids.length - 1;
    if (j == null) return;
    e.preventDefault();
    setCursor(ids[j]);
    refs.current[ids[j]]?.focus();
  };
  return (
    <nav
      className="st-progress"
      aria-label={CHROME.progressLabel}
      onKeyDown={onKeyDown}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setCursor(null); }}
    >
      {chapters.map((c, i) => (
        <button
          key={c.id}
          ref={(el) => { refs.current[c.id] = el; }}
          type="button"
          className={'st-seg' + (i <= at ? ' done' : '') + (i === at ? ' on' : '')}
          aria-label={c.label}
          aria-current={active === c.id ? 'step' : undefined}
          tabIndex={current === c.id ? 0 : -1}
          onClick={() => goToMoment(c.id)}
        >
          <span className="st-seg-label" aria-hidden="true">{c.label}</span>
        </button>
      ))}
    </nav>
  );
}

// The bottom bar, as on the recap it parodies: a round Next on the left, and
// "Share this story" in the middle on the moments that have a card.
function BottomBar({ active, chapters, cards, onShare }) {
  const ids = chapters.map((c) => c.id);
  const i = ids.indexOf(active);
  const next = i >= 0 && i < ids.length - 1 ? chapters[i + 1] : null;
  const card = cards.find((c) => c.chapter === active);
  return (
    <div className="st-bottom">
      {next && (
        <button type="button" className="st-next" onClick={() => goToMoment(next.id)} aria-label={CHROME.next + ': ' + next.label}>
          <span className="st-next-l" aria-hidden="true">{CHROME.next}</span>
          <span className="st-next-btn" aria-hidden="true">
            {/* Drawn, not typed: a text arrow sits off-centre in its own
                glyph box, so it never lands in the middle of the circle. */}
            <svg viewBox="0 0 20 20" width="18" height="18" focusable="false">
              <path d="M10 3.5 V16 M4.5 10.5 L10 16 L15.5 10.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      )}
      {card && (
        <button type="button" className="st-share-pill" onClick={() => onShare(card)}>{CHROME.share}</button>
      )}
    </div>
  );
}

// Act I: the reveal. Full-screen moments that snap into place one at a time,
// above the working dashboard. Purely presentational: it reads the same
// aggregates the dashboard reads and never touches the store.
export default function Story({ profile, agg, macc, voice, onStart, onSkip, onEnd, onFinish, onPlan, onCopyLink, onGuessLock, lastYear, gated = false, onSeeExample }) {
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const d = useMemo(() => buildStoryData(profile, agg, macc, voice), [profile, agg, macc, voice]);
  const character = useMemo(() => classifyCharacter(agg), [agg]);
  const cards = useMemo(() => shareCardsFor(d, voice, character), [d, voice, character]);
  const [active, setActive] = useState('st-cover');
  const [chromeOn, setChromeOn] = useState(true);
  const [bottomOn, setBottomOn] = useState(true);
  const [sharing, setSharing] = useState(null);
  // The lock-in guess (own voice only). Locked means locked: the verdict on
  // the total moment reads from it. It is kept on the audit in this browser
  // (onGuessLock), so next year's lock-in can show how it went; it never
  // leaves the device.
  const [guess, setGuess] = useState(10);
  const [guessLocked, setGuessLocked] = useState(false);
  const rootRef = useRef(null);
  const endRef = useRef(null);

  // Chapters whose moments actually render for this audit.
  const chapters = useMemo(() => CHAPTERS.filter((c) => {
    if (c.id === 'st-lockin') return voice === 'own';
    if (c.id === 'st-equiv') return d.total > 0.005;
    if (c.id === 'st-months') return !!d.worst;
    if (c.id === 'st-grid') return !!d.gridSwap;
    if (c.id === 'st-needle') return d.needle.length > 0;
    if (c.id === 'st-top') return d.ranked.length > 0;
    if (c.id === 'st-trips') return !!d.trips;
    if (c.id === 'st-character') return !!character;
    return true;
  }), [d, voice, character]);

  // Track the active chapter for the progress bar. Re-registered whenever the
  // chapter set changes, so moments that appear or vanish after a log edit
  // stay observed and `active` never points at an unmounted section.
  useEffect(() => {
    const sections = rootRef.current?.querySelectorAll('.st-moment');
    if (!sections || !('IntersectionObserver' in window)) return undefined;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, [chapters, gated]);

  // Reaching the outro marks the story as seen for future visits.
  useEffect(() => {
    const el = endRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const obs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { onEnd(); obs.disconnect(); }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [onEnd, gated]);

  // The story chrome belongs to the story: each bar shows only while the story
  // is behind it. The top bar steps aside once the story's foot rises within
  // a bar's height of the top of the screen, the bottom bar once the foot
  // lifts off the bottom, so neither ever sits over the dashboard. Measured
  // on scroll rather than by an observer, because an observer counts an edge
  // that only touches its band as still on screen. The page snaps moment to
  // moment only while the top bar is up, so the dashboard scrolls freely.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const BAR = 88;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const foot = el.getBoundingClientRect().bottom;
      setChromeOn(foot > BAR);
      setBottomOn(foot > window.innerHeight - 1);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('st-snap', chromeOn && !gated);
    return () => html.classList.remove('st-snap');
  }, [chromeOn, gated]);

  const onReplay = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  const onExplore = () => { onFinish(); };

  // The front door alone: one screen, so no progress bar, no skip and no
  // share bar, just the way home.
  if (gated) {
    return (
      <div className="st-root st-gated" ref={rootRef}>
        <header className="st-chrome">
          <div className="st-chrome-row">
            <a href="../" className="st-home" aria-label="Back to the profile"><Wordmark /></a>
          </div>
        </header>
        <Cover d={d} voice={voice} onStart={onStart} reduced={reduced} gated onSeeExample={onSeeExample} />
      </div>
    );
  }

  return (
    <div className="st-root" ref={rootRef}>
      {chromeOn && (
        <header className="st-chrome">
          <ProgressBar active={active} chapters={chapters} />
          <div className="st-chrome-row">
            <a href="../" className="st-home" aria-label="Back to the profile"><Wordmark /></a>
            <div className="st-chrome-right">
              {/* The worked example keeps a way in on screen the whole way
                  through: motivation peaks mid-story, not at the cover. */}
              {voice === 'example' && active !== 'st-cover' && (
                <button type="button" className="st-cta-pill" onClick={onStart}>{CHROME.floatCta} →</button>
              )}
              <button type="button" className="st-skip" onClick={onSkip}>{CHROME.skip} ↓</button>
            </div>
          </div>
        </header>
      )}
      {bottomOn && <BottomBar active={active} chapters={chapters} cards={cards} onShare={setSharing} />}
      {sharing && (
        <ShareSheet
          kind={sharing.kind}
          data={{ ...sharing.data, fy: d.fy, fyNote: d.fyNote }}
          linkedIn={sharing.linkedIn}
          initialFormat="story"
          onClose={() => setSharing(null)}
        />
      )}

      <Cover d={d} voice={voice} onStart={onStart} reduced={reduced} />
      <YearTicker d={d} voice={voice} reduced={reduced} />
      {voice === 'own' && (
        <LockIn
          goTo={goToMoment}
          guess={guess} setGuess={setGuess} locked={guessLocked}
          marks={d.marks} lastYear={lastYear}
          onLock={() => { setGuessLocked(true); if (onGuessLock) onGuessLock(guess); }}
          onSkip={() => setGuessLocked(false)}
        />
      )}
      <TotalReveal d={d} voice={voice} guess={guessLocked ? guess : null} reduced={reduced} />
      <Bench d={d} voice={voice} />
      {d.total > 0.005 && <Equivalences d={d} />}
      <Trips d={d} voice={voice} />
      <TopCards d={d} voice={voice} />
      <GridSwap d={d} />
      <WorstMonth d={d} voice={voice} />
      {character && <CharacterMoment d={d} voice={voice} character={character} />}
      <Needle d={d} profile={profile} agg={agg} voice={voice} onPlan={onPlan} />
      <Outro d={d} voice={voice} cards={cards} onStart={onStart} onExplore={onExplore} onReplay={onReplay} onCopyLink={onCopyLink} endRef={endRef} />
    </div>
  );
}
