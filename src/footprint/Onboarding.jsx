import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COUNTRIES, regionsForCountry, roadFuelSetFor, DIET_TYPES, CLOTHING_ITEMS, ELECTRICITY,
  AIRPORTS, airportByCode, POPULAR_DESTS, ROUGH_FLIGHT_KM,
  PT_FARE_CAPS, PT_FARE_CAPS_ASOF,
} from './data/factors';
import { ONBOARD, ENERGY_PRESETS } from './data/copy';
import { OB, fill } from './data/storyCopy';
import {
  DEFAULTS, ADVANCED_DEFAULTS, GAS_DEFAULTS, buildProfileFromOnboarding,
  calendarPeriod, rollingPeriod, periodFor, forecastText, monthOptionsFor, moveSplit,
  homeAirportFor, flightLegs, flightTripKm,
} from './lib/survey';
import Range from '../components/Range';
import { prefersReducedMotion } from '../utils/media';
import './survey.css';

// In-progress answers persist here so Escape or the close button never
// discards typed answers; the draft belongs to the guided audit alone and is
// cleared the moment the audit is built.
const DRAFT_KEY = 'cw-footprint-draft-v1';

// Something the visitor just added (a trip, a stop, the earlier home's
// questions) arrives rather than snapping in: Magic UI's AnimatedListItem
// spring (stiffness 350, damping 40), ported to framer-motion, with a small
// scale from the top edge instead of from nothing so a tall card does not
// balloon. Removal is quicker than arrival. Skipped outright under reduced
// motion, and `initial={false}` on the presence keeps what was already
// there on open from animating in.
const APPEAR = {
  initial: { opacity: 0, scale: 0.96, y: -6 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 350, damping: 40 } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.15, ease: [0.4, 0, 1, 1] } },
  style: { originY: 0 },
};
function Appear({ children, className }) {
  if (prefersReducedMotion()) return <div className={className}>{children}</div>;
  return <motion.div className={className} {...APPEAR}>{children}</motion.div>;
}

// Stable keys for cards and stops, so removing one in the middle animates
// that one out instead of the last.
let keySeq = 0;
const nextKey = () => 'k' + (++keySeq) + '-' + Date.now().toString(36);

// A trip rarely has more than a handful of stops; the cap keeps a card usable.
const MAX_STOPS = 5;

// A stored flight card may be malformed, so each field falls back to the
// shape addFlight creates.
const sanitiseFlight = (f) => ({
  from: typeof f.from === 'string' ? f.from : '',
  to: typeof f.to === 'string' ? f.to : '',
  ret: f.ret !== false,
  cabin: ONBOARD.flights.cabins[f.cabin] ? f.cabin : 'economy',
  month: typeof f.month === 'string' ? f.month : '',
  pax: Number.isFinite(f.pax) ? f.pax : 1,
  nights: Number.isFinite(f.nights) ? f.nights : 0,
  key: typeof f.key === 'string' ? f.key : nextKey(),
  stops: Array.isArray(f.stops)
    ? f.stops.filter((x) => x && typeof x === 'object').slice(0, MAX_STOPS).map((x) => ({
      code: typeof x.code === 'string' ? x.code : '',
      nights: Number.isFinite(x.nights) ? x.nights : 0,
      key: typeof x.key === 'string' ? x.key : nextKey(),
    }))
    : [],
});

// Read the saved draft, or null. Everything is validated against DEFAULTS
// (only known keys, each held to its default's type, merged over the
// defaults) so a malformed draft can never crash the flow, and storage
// access is wrapped because sessionStorage itself can throw.
function readDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || !d.answers || typeof d.answers !== 'object') return null;
    const answers = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS)) {
      const v = d.answers[k];
      if (v === undefined) continue;
      if (k === 'flights') {
        if (Array.isArray(v)) answers.flights = v.filter((f) => f && typeof f === 'object').map(sanitiseFlight);
      } else if (k === 'clothingItems') {
        if (v && typeof v === 'object') {
          answers.clothingItems = { ...DEFAULTS.clothingItems };
          for (const ck of Object.keys(DEFAULTS.clothingItems)) {
            if (Number.isFinite(v[ck])) answers.clothingItems[ck] = v[ck];
          }
        }
      } else if (k === 'energyPreset' || k === 'energyPresetPrev') {
        // The nullable fields: a preset id string, or null for none.
        if (v === null || typeof v === 'string') answers[k] = v;
      } else if (typeof v === typeof DEFAULTS[k] && (typeof v !== 'number' || Number.isFinite(v))) {
        answers[k] = v;
      }
    }
    // Enumerated fields are indexed straight into their tables, so an
    // unknown value falls back rather than crashing a step or the build.
    if (!COUNTRIES[answers.country]) answers.country = DEFAULTS.country;
    if (!regionsForCountry(answers.country).some(([k]) => k === answers.state)) {
      answers.state = COUNTRIES[answers.country].defaultRegion;
    }
    if (!DIET_TYPES[answers.dietType]) answers.dietType = DEFAULTS.dietType;
    if (!roadFuelSetFor(answers.country)[answers.fuelType]) answers.fuelType = DEFAULTS.fuelType;
    for (const k of ['energyPreset', 'energyPresetPrev']) {
      if (answers[k] && !ENERGY_PRESETS[answers.country].some((p) => p.id === answers[k])) answers[k] = null;
    }
    if (answers.periodKind !== 'rolling') answers.periodKind = 'calendar';
    if (answers.prevState && !regionsForCountry(answers.country).some(([k]) => k === answers.prevState)) answers.prevState = '';
    if (!/^\d{4}-\d{2}$/.test(answers.moveMonth)) answers.moveMonth = '';
    const step = Number.isInteger(d.step) && d.step >= 0 && d.step <= 5 ? d.step : 0;
    const mode = d.mode === 'express' || d.mode === 'full' ? d.mode : null;
    return { answers, step, mode };
  } catch {
    return null;
  }
}

const clearDraft = () => {
  try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
};

const regionLabel = (key) => (ELECTRICITY[key] || {}).label || key;

// "December 2025 to November 2026": the rolling window in words.
const rollingSpan = (p) => {
  const f = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
  return f(p.start) + ' to ' + f(p.end);
};

// Airports grouped by region for the From/To dropdowns, order preserved.
const AIRPORT_GROUPS = (() => {
  const out = [];
  for (const p of AIRPORTS) {
    let g = out.find((x) => x.region === p.region);
    if (!g) { g = { region: p.region, items: [] }; out.push(g); }
    g.items.push(p);
  }
  return out;
})();

// ---- Input primitives ------------------------------------------------------

function Chips({ label, options, value, onChange, note, icon }) {
  return (
    <div className="ob-field" role="group" aria-label={label}>
      <span className="ob-label">{label}</span>
      <div className="ob-chips">
        {options.map((o) => (
          <button
            key={String(o.value)} type="button"
            className={'ob-chip' + (value === o.value ? ' on' : '')}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
            {o.note && <em>{o.note}</em>}
          </button>
        ))}
      </div>
      {note && <span className="ob-note">{note}</span>}
    </div>
  );
}

// Chips stop working as a picker somewhere past a dozen options: fifty-three
// US states wrap into a wall nobody scans. Past the threshold the same
// question becomes a native select, which is searchable by typing and stays
// one control on a phone.
const CHIP_LIMIT = 12;

function RegionPicker({ label, options, value, onChange, note, icon }) {
  if (options.length <= CHIP_LIMIT) {
    return <Chips icon={icon} label={label} options={options} value={value} onChange={onChange} note={note} />;
  }
  return (
    <div className="ob-field">
      <span className="ob-label">{label}</span>
      <label className="ob-fl-field ob-regionsel">
        <span className="sr-only">{label}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      {note && <span className="ob-note">{note}</span>}
    </div>
  );
}

function Stepper({ label, value, onChange, min = 0, max = 99, step = 1, icon, compact }) {
  const clamp = (v) => Math.min(max, Math.max(min, v));
  // Typing needs a transient state (empty, or the first digit of a bigger
  // number), so the input holds local text and only a parseable figure is
  // committed; blur reconciles the text with the clamped value. The +/-
  // buttons work on the numeric value directly.
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  const onType = (raw) => {
    setText(raw);
    if (raw === '' || raw === '-') return;
    const n = Number(raw);
    if (!isNaN(n)) onChange(clamp(n));
  };
  const onBlurInput = () => {
    const n = Number(text);
    setText(String(text === '' || isNaN(n) ? value : clamp(n)));
  };
  return (
    <div className={compact ? 'ob-field ob-field-compact' : 'ob-field'}>
      <span className="ob-label">{label}</span>
      <div className="ob-stepper">
        <button type="button" aria-label={'Decrease ' + label} onClick={() => onChange(clamp(value - step))}>−</button>
        <input
          type="number" min={min} max={max} step={step} value={text}
          aria-label={label}
          onChange={(e) => onType(e.target.value)}
          onBlur={onBlurInput}
        />
        <button type="button" aria-label={'Increase ' + label} onClick={() => onChange(clamp(value + step))}>+</button>
        {/* The +/- buttons keep focus, so echo the new value politely. */}
        <span className="sr-only" role="status">{value}</span>
      </div>
    </div>
  );
}

// Slide it, or type it. The number beside the label is a real input, so a
// visitor who knows their exact bill can enter it instead of hunting for the
// right slider position. The two stay in sync; typing clamps to the range.
function SliderField({ label, value, onChange, min, max, step, unit, icon, note }) {
  const [text, setText] = useState(String(value));
  // Reflect slider drags (and any external change) back into the input.
  useEffect(() => { setText(String(value)); }, [value]);
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const onType = (raw) => {
    setText(raw);
    if (raw === '' || raw === '-') return;
    const n = Number(raw);
    if (!isNaN(n)) onChange(clamp(n));
  };
  const onBlurInput = () => {
    const n = Number(text);
    setText(String(text === '' || isNaN(n) ? value : clamp(n)));
  };
  return (
    <div className="ob-field">
      <div className="ob-slider-head">
        <span className="ob-label">{label}</span>
        <span className="ob-value">
          <input
            type="number" className="ob-value-input" inputMode="decimal"
            min={min} max={max} step={step} value={text}
            aria-label={label + ', type an exact figure'}
            onChange={(e) => onType(e.target.value)}
            onBlur={onBlurInput}
          />
          <em> {unit}</em>
        </span>
      </div>
      <Range
        className="ob-range"
        min={min} max={max} step={step} value={value}
        ticks={(max - min) / step}
        aria-label={label}
        aria-valuetext={value.toLocaleString() + ' ' + unit}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {note && <span className="ob-note">{note}</span>}
    </div>
  );
}

// An airport dropdown, grouped by region. Any From can pair with any To.
function AirportSelect({ label, value, placeholder, onChange }) {
  return (
    <label className="ob-fl-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {AIRPORT_GROUPS.map((g) => (
          <optgroup key={g.region} label={g.region}>
            {g.items.map((p) => <option key={p.code} value={p.code}>{p.city}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

// One flight, as its own editable card: From, To, return or one way, cabin,
// month, and the seats you paid for. Editable at any time; removable. No
// carbon shown here on purpose, so the reveal keeps its punch; the distance is
// shown because it makes the estimate feel transparent, not because it spoils it.
function FlightCard({ fl, index, monthOptions, onChange, onRemove, onDuplicate }) {
  const set = (k, v) => onChange({ ...fl, [k]: v });
  const stops = fl.stops || [];
  const setStop = (i, next) => set('stops', stops.map((st, j) => (j === i ? { ...st, ...next } : st)));
  const legs = flightLegs(fl);
  let distText = ONBOARD.flights.pickTo;
  if (fl.to && fl.from && fl.from === fl.to && !stops.some((st) => st.code)) distText = ONBOARD.flights.sameCities;
  else if (legs.length > 1) distText = fill(ONBOARD.flights.distTrip, { km: flightTripKm(fl).toLocaleString(), n: legs.length });
  else if (legs.length) distText = fill(ONBOARD.flights.dist, { km: legs[0].km.toLocaleString() });
  return (
    <div className="ob-fcard">
      <div className="ob-fcard-head">
        <span className="ob-fcard-n">{fill(ONBOARD.flights.tripLabel, { n: index + 1 })}</span>
        <span className="ob-fcard-btns">
          <button type="button" className="ob-remove" onClick={onDuplicate}>{ONBOARD.flights.duplicate}</button>
          <button type="button" className="ob-remove" onClick={onRemove}>{ONBOARD.flights.remove} ×</button>
        </span>
      </div>
      <div className="ob-fcard-route">
        <AirportSelect label={ONBOARD.flights.from} value={fl.from} placeholder={ONBOARD.flights.pickFrom} onChange={(v) => set('from', v)} />
        <span className="ob-fcard-arrow" aria-hidden="true">→</span>
        <AirportSelect label={ONBOARD.flights.to} value={fl.to} placeholder={ONBOARD.flights.pickTo} onChange={(v) => set('to', v)} />
      </div>
      {/* A circuit or a stopover: each stop is a city on the way out, with
          its own nights. The return leg flies home from the last city. */}
      <AnimatePresence initial={false}>
      {stops.map((st, i) => (
        <Appear className="ob-fcard-stop" key={st.key || i}>
          <AirportSelect label={fill(ONBOARD.flights.stop, { n: i + 1 })} value={st.code} placeholder={ONBOARD.flights.pickStop} onChange={(v) => setStop(i, { code: v })} />
          <Stepper compact icon="building" label={ONBOARD.flights.stopNights} value={st.nights || 0} min={0} max={90} onChange={(v) => setStop(i, { nights: v })} />
          <button type="button" className="ob-remove" onClick={() => set('stops', stops.filter((_, j) => j !== i))}>
            {ONBOARD.flights.removeStop} ×
          </button>
        </Appear>
      ))}
      </AnimatePresence>
      {stops.length < MAX_STOPS && (
        <button type="button" className="fp-linkbtn ob-addstop" onClick={() => set('stops', [...stops, { code: '', nights: 0, key: nextKey() }])}>
          + {stops.length ? ONBOARD.flights.addStopMore : ONBOARD.flights.addStop}
        </button>
      )}
      {stops.length > 0 && <p className="ob-note">{ONBOARD.flights.stopNote}</p>}
      <div className="ob-fcard-opts">
        <div className="ob-seg2" role="group" aria-label={ONBOARD.flights.trip}>
          <button type="button" className={'ob-seg2-btn' + (fl.ret ? ' on' : '')} aria-pressed={fl.ret} onClick={() => set('ret', true)}>{ONBOARD.flights.roundTrip}</button>
          <button type="button" className={'ob-seg2-btn' + (!fl.ret ? ' on' : '')} aria-pressed={!fl.ret} onClick={() => set('ret', false)}>{ONBOARD.flights.oneWay}</button>
        </div>
        <label className="ob-fl-field">
          <span>{ONBOARD.flights.cabin}</span>
          <select value={fl.cabin} onChange={(e) => set('cabin', e.target.value)}>
            {Object.entries(ONBOARD.flights.cabins).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="ob-fl-field">
          <span>{ONBOARD.flights.when}</span>
          <select value={fl.month} onChange={(e) => set('month', e.target.value)}>
            <option value="">{ONBOARD.flights.whenAny}</option>
            {monthOptions.map((m) => (
              <option key={m.value} value={m.value}>{m.label + (m.upcoming ? ONBOARD.flights.whenUpcoming : '')}</option>
            ))}
          </select>
        </label>
        {/* Nights belong to the trip: the destination country prices them. */}
        <Stepper compact icon="building" label={ONBOARD.flights.nights} value={fl.nights || 0} min={0} max={90} onChange={(v) => set('nights', v)} />
      </div>
      {/* Seats-for-others is an edge case, so it folds away; a card already
          carrying more than one seat keeps it open. */}
      <details className="ob-disclose ob-fl-more" open={fl.pax > 1 || undefined}>
        <summary>{ONBOARD.flights.paxSummary}</summary>
        <Stepper compact icon="people" label={ONBOARD.flights.passengers} value={fl.pax} min={1} max={9} onChange={(v) => set('pax', v)} />
        <p className="ob-note">{ONBOARD.flights.passengersNote}</p>
      </details>
      <p className="ob-fcard-dist">{distText}</p>
    </div>
  );
}

// The corner swarm: a cluster of dots that thickens as answers land, echoing
// the reveal's one-dot-is-ten-kilograms field. Felt mass with no number
// attached, so the reveal keeps its punch: the count follows how many
// questions have answers, never how big the answers are. Positions are a
// deterministic golden-angle spiral; purely decorative.
function SwarmMeter({ answers: a, step }) {
  // A visible burst when a new answer lands: reaction without a number, so
  // the meter reads as alive while the total stays for the reveal.
  const [pulse, setPulse] = useState(false);
  const signals =
    2 + step * 2
    + (a.kwhQuarter > 0 ? 2 : 0) + (a.gasQuarter > 0 ? 2 : 0)
    + (a.carKmWeek > 0 ? 2 : 0) + (a.rideshareWeek > 0 ? 1 : 0) + (a.ptWeek > 0 ? 1 : 0)
    + a.flights.filter((f) => flightLegs(f).length).length * 4
    + (a.hotelNightsOther > 0 ? 1 : 0)
    + (a.parcelsMonth > 0 ? 1 : 0) + (a.intlOrdersMonth > 0 ? 1 : 0)
    + [a.clothingMonth, a.electronicsMonth, a.entertainmentMonth, a.healthMonth, a.otherGoodsMonth]
      .filter((v) => v > 0).length
    + (a.homeNewBuild && a.homeAreaM2 > 0 ? 2 : 0);
  const n = Math.min(64, 6 + signals * 2);
  const prevSignals = useRef(signals);
  useEffect(() => {
    const grew = signals > prevSignals.current;
    prevSignals.current = signals;
    if (!grew || prefersReducedMotion()) return undefined;
    setPulse(true);
    const id = window.setTimeout(() => setPulse(false), 600);
    return () => window.clearTimeout(id);
  }, [signals]);
  const GA = 2.399963;
  return (
    <div className="ob-swarm" aria-hidden="true">
      <div className={'ob-swarm-dots' + (pulse ? ' pulse' : '')}>
        {Array.from({ length: n }).map((_, i) => {
          const r = 5.5 * Math.sqrt(i);
          return (
            <i
              key={i}
              style={{
                left: 58 + Math.cos(i * GA) * r + 'px',
                top: 50 + Math.sin(i * GA) * r * 0.82 + 'px',
              }}
            />
          );
        })}
      </div>
      <span className="ob-swarm-l">{OB.swarmLabel}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The guided audit, staged full-screen. The visitor answers five short steps;
// the profile is built the moment the last step lands. Deliberately spoiler-
// free: no running total, no per-line tonnes, no ranking. The number, its
// shape and its context all belong to the reveal that follows.
// ---------------------------------------------------------------------------
export default function Onboarding({ onDone, onBuilt, onCancel }) {
  // Resume a draft left by Escape or the close button, step included; a
  // fresh open (no draft, or a completed audit that cleared it) starts from
  // the defaults.
  const [draft] = useState(readDraft);
  const [step, setStep] = useState(draft ? draft.step : 0);
  const [a, setA] = useState(draft ? draft.answers : DEFAULTS);
  // Which path the visitor picked: null shows the chooser, 'express' the
  // one-screen estimate, 'full' the staged audit. A resumed draft keeps its
  // path so reopening lands where the visitor left off.
  const [mode, setMode] = useState(draft ? draft.mode : null);
  // The audit window's twelve months, oldest first, for the optional
  // when-was-it picker. Value is a mid-month date inside the window.
  // The calendar year is only on offer late in the year and early in the
  // next; outside that the audit runs on the last twelve months and the
  // question is not asked.
  const periodChoices = useMemo(() => ({ calendar: calendarPeriod(), rolling: rollingPeriod() }), []);
  const period = useMemo(() => periodFor(a.periodKind), [a.periodKind]);
  const forecast = forecastText(period, true);
  const monthOptions = useMemo(() => monthOptionsFor(period), [period]);
  const move = moveSplit(a, period);
  const headRef = useRef(null);
  const set = (k, v) => setA((s) => ({ ...s, [k]: v }));

  // Changing the number of adults rescales a chosen "typical home" preset, so
  // the whole-home estimate grows with the household instead of being split
  // ever thinner. A hand-typed bill (no preset selected) is left untouched.
  const setHousehold = (v) => setA((s) => {
    const next = { ...s, householdSize: v };
    const pr = s.energyPreset && ENERGY_PRESETS[s.country].find((x) => x.id === s.energyPreset);
    if (pr) { next.kwhQuarter = pr.kwhPerAdult * v; next.gasQuarter = pr.gasPerAdult * v; }
    return next;
  });

  // The earlier home's preset follows its own household the same way.
  const setPrevHousehold = (v) => setA((s) => {
    const next = { ...s, prevHouseholdSize: v };
    const pr = s.energyPresetPrev && ENERGY_PRESETS[s.country].find((x) => x.id === s.energyPresetPrev);
    if (pr) { next.kwhQuarterPrev = pr.kwhPerAdult * v; next.gasQuarterPrev = pr.gasPerAdult * v; }
    return next;
  });

  // Choosing the state you live in now as the one you moved from would make
  // the move a no-op, so the earlier state steps aside to another region.
  const setState = (state) => setA((s) => {
    const next = { ...s, state };
    if (s.prevState === state) {
      next.prevState = regionsForCountry(s.country).map(([k]) => k).find((k) => k !== state) || '';
    }
    return next;
  });

  // Saying "I moved" opens the earlier home on sensible starting answers: a
  // different region where there is one, the middle of the window, and the
  // same household and bills as now, each of which the visitor then corrects.
  const setMoved = (moved) => setA((s) => {
    if (!moved) return { ...s, moved: false };
    const regions = regionsForCountry(s.country).map(([k]) => k);
    return {
      ...s, moved: true,
      prevState: s.prevState || regions.find((k) => k !== s.state) || s.state,
      moveMonth: monthOptions.some((m) => m.key === s.moveMonth) ? s.moveMonth : monthOptions[6].key,
      prevHouseholdSize: s.moved ? s.prevHouseholdSize : s.householdSize,
      energyPresetPrev: s.moved ? s.energyPresetPrev : s.energyPreset,
      kwhQuarterPrev: s.moved ? s.kwhQuarterPrev : s.kwhQuarter,
      gasQuarterPrev: s.moved ? s.gasQuarterPrev : s.gasQuarter,
    };
  });

  // Switching country swaps the factor set and the units a bill reads in, so
  // the place resets to the country's default region, the gas figure resets
  // to a local-unit starting point, and any chosen preset is re-applied from
  // the country's own preset table.
  const setCountry = (country) => setA((s) => {
    if (s.country === country) return s;
    const next = {
      ...s, country,
      state: COUNTRIES[country].defaultRegion,
      gasQuarter: GAS_DEFAULTS[country],
      energyPreset: null,
      // The earlier home is asked about in the new country's regions and
      // units, so it starts again too.
      moved: false, prevState: '', energyPresetPrev: null, gasQuarterPrev: GAS_DEFAULTS[country],
    };
    const pr = s.energyPreset && ENERGY_PRESETS[country].find((x) => x.id === s.energyPreset);
    if (pr) {
      next.energyPreset = s.energyPreset;
      next.kwhQuarter = pr.kwhPerAdult * s.householdSize;
      next.gasQuarter = pr.gasPerAdult * s.householdSize;
    }
    return next;
  });

  // Step 5 is the optional detail; step 6 is the done pane where the profile is
  // built and saved.
  const doneProfile = useMemo(() => (step === 6 ? buildProfileFromOnboarding(a) : null), [step, a]);

  // Skipping the optional step clears anything typed into it, so "Skip" always
  // means "add nothing", then jumps to the done pane.
  const skipAdvanced = () => setA((s) => ({ ...s, ...ADVANCED_DEFAULTS }));

  // Keep the draft current while the visitor is mid-flow, so Escape or the
  // cross closes without data loss. Step 6 never writes: the audit is built
  // there and a completed build must not leave a stale draft behind.
  useEffect(() => {
    if (step >= 6) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, answers: a, mode }));
    } catch { /* storage unavailable; the flow runs, closing just loses the draft */ }
  }, [step, a, mode]);

  // The done pane says the audit is saved, so save it as the pane appears;
  // closing with Escape or the cross after that point loses nothing. The
  // draft has served its purpose once the profile exists, so it goes too.
  useEffect(() => {
    if (!doneProfile) return;
    clearDraft();
    onBuilt(doneProfile);
  }, [doneProfile, onBuilt]);

  // Focus the incoming step's heading after the pane transition settles.
  useEffect(() => {
    const id = window.setTimeout(() => headRef.current?.focus(), prefersReducedMotion() ? 0 : 320);
    return () => window.clearTimeout(id);
  }, [step, mode]);

  useEffect(() => {
    // Modality itself (inert on everything behind) is applied declaratively
    // by FootprintApp, so it survives story remounts mid-flow. This effect
    // handles the rest: Escape, scroll lock, and returning focus to the
    // control that opened the dialog when it closes.
    const opener = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      if (opener && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    };
  }, [onCancel]);

  const addFlight = (to = '') => {
    setA((s) => ({
      ...s,
      flights: [...s.flights, { from: homeAirportFor(s.state, s.country), to, ret: true, cabin: 'economy', month: '', pax: 1, nights: 0, stops: [], key: nextKey() }],
    }));
  };
  const updateFlight = (i, next) => setA((s) => ({ ...s, flights: s.flights.map((f, j) => (j === i ? next : f)) }));
  const removeFlight = (i) => setA((s) => ({ ...s, flights: s.flights.filter((_, j) => j !== i) }));
  const duplicateFlight = (i) => setA((s) => ({
    ...s,
    flights: [...s.flights.slice(0, i + 1), { ...s.flights[i], key: nextKey(), stops: (s.flights[i].stops || []).map((x) => ({ ...x, key: nextKey() })) }, ...s.flights.slice(i + 1)],
  }));

  // Entering the quick path pre-selects the plain apartment preset when no
  // preset is chosen, so the assumption is visible on screen rather than a
  // silent default underneath.
  const chooseMode = (m) => {
    setMode(m);
    // The full flow puts the dwelling and roof questions on screen, so leaving
    // them on their defaults is an answer. Only the quick path, which never
    // shows them, records an assumption for the results page to offer back.
    if (m === 'full') setA((s) => ({ ...s, dwellingAnswered: true }));
    if (m === 'express') {
      setA((s) => {
        if (s.energyPreset) return s;
        const pr = ENERGY_PRESETS[s.country].find((x) => x.id === 'apt');
        return pr ? { ...s, energyPreset: 'apt', kwhQuarter: pr.kwhPerAdult * s.householdSize, gasQuarter: pr.gasPerAdult * s.householdSize } : s;
      });
    }
  };

  const dietOptions = Object.entries(DIET_TYPES).map(([k, v]) => ({
    value: k,
    label: v.label.split(' (')[0],
    note: ONBOARD.food.dietHints[k] || '',
  }));

  const ptCap = PT_FARE_CAPS[a.state];
  const ptCapActive = ptCap && !a.ptCapOverride && a.ptWeek > ptCap.weekly;
  const flightsReady = a.flights.filter((f) => flightLegs(f).length).length;

  // Household split reminder for the energy step, in plain words, no carbon.
  const splitNote = a.householdSize > 1
    ? fill(ONBOARD.energy.splitNote, { n: a.householdSize, s: a.householdSize > 1 ? 's' : '' })
    : ONBOARD.energy.splitNoteSolo;

  // One home's energy questions: a typical-home preset to start from, then
  // the two figures off a bill. Dragging or typing a real bill is whole-home
  // too, so it clears the preset (household size no longer rescales it) and
  // the engine still splits it per adult. Gas reads in the unit a local bill
  // shows (MJ, kWh or therms) and converts to MJ when the profile builds.
  // Asked once normally, and once per home after a move.
  const homeEnergy = ({ title, presetKey, kwhKey, gasKey, adults, note }) => (
    <div className={title ? 'ob-homecard' : undefined} key={presetKey}>
      {title && <h4 className="ob-homecard-t">{title}</h4>}
      <Chips
        icon={title ? undefined : 'house'}
        label={ONBOARD.energy.presetLabel}
        options={ENERGY_PRESETS[a.country].map((pr) => ({ value: pr.id, label: pr.label, note: pr.bill }))}
        value={a[presetKey]}
        onChange={(id) => {
          const pr = ENERGY_PRESETS[a.country].find((x) => x.id === id);
          if (pr) setA((s) => ({ ...s, [presetKey]: id, [kwhKey]: pr.kwhPerAdult * adults, [gasKey]: pr.gasPerAdult * adults }));
        }}
        note={note}
      />
      <SliderField icon="bolt" label={ONBOARD.energy.kwh} value={a[kwhKey]} min={0} max={8000} step={10} unit="kWh"
        onChange={(v) => setA((s) => ({ ...s, [kwhKey]: v, [presetKey]: null }))} />
      <SliderField icon="flame" label={fill(ONBOARD.energy.gas, { unit: COUNTRIES[a.country].gasUnit })}
        value={a[gasKey]} min={0} max={COUNTRIES[a.country].gasMax} step={COUNTRIES[a.country].gasStep} unit={COUNTRIES[a.country].gasUnit}
        onChange={(v) => setA((s) => ({ ...s, [gasKey]: v, [presetKey]: null }))} />
      {title && (
        <p className="ob-note">
          {adults > 1 ? fill(ONBOARD.energy.homeSplit, { n: adults }) : ONBOARD.energy.homeSplitSolo}
        </p>
      )}
    </div>
  );

  const panes = [
    <div key="you">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.you.title}</h3>
      </div>
      <p>{ONBOARD.you.sub}</p>
      {periodChoices.calendar && (
        <Chips
          icon="clock"
          label={ONBOARD.you.period}
          options={[
            {
              value: 'calendar',
              label: fill(ONBOARD.you.periodCalendar, { label: periodChoices.calendar.label }),
              note: periodChoices.calendar.forecastFrom
                ? fill(ONBOARD.you.periodCalendarForecast, { months: forecastText(periodChoices.calendar) })
                : ONBOARD.you.periodCalendarDone,
            },
            { value: 'rolling', label: ONBOARD.you.periodRolling, note: rollingSpan(periodChoices.rolling) },
          ]}
          value={period.kind} onChange={(v) => set('periodKind', v)}
          note={forecast ? fill(ONBOARD.you.periodNote, { months: forecast, label: period.label }) : undefined}
        />
      )}
      <Chips
        icon="globe"
        label={ONBOARD.you.country}
        options={Object.entries(COUNTRIES).map(([k, c]) => ({ value: k, label: c.label }))}
        value={a.country} onChange={setCountry}
        note={a.country === 'US' ? ONBOARD.you.usGridNote : undefined}
      />
      {regionsForCountry(a.country).length > 1 && (
        <RegionPicker
          icon="pin"
          label={COUNTRIES[a.country].regionQuestion || ONBOARD.you.state}
          options={regionsForCountry(a.country).map(([k, v]) => ({ value: k, label: v.label }))}
          value={a.state} onChange={setState}
          note={ONBOARD.you.stateNote}
        />
      )}
      <Stepper icon="people" label={ONBOARD.you.household} value={a.householdSize} min={1} max={10} onChange={setHousehold} />
      <p className="ob-note">{ONBOARD.you.householdNote}</p>
      {/* A move changes the grid and the household the bills are split
          across, so it is asked here, where both are set. The earlier home's
          bills are asked for on the energy step. */}
      {regionsForCountry(a.country).length > 1 && (
      <Chips
        icon="pin"
        label={fill(ONBOARD.you.moved, { window: period.kind === 'calendar' ? ONBOARD.you.movedWindowYear : ONBOARD.you.movedWindowRolling })}
        options={[
          { value: false, label: ONBOARD.you.movedNo },
          { value: true, label: ONBOARD.you.movedYes },
        ]}
        value={a.moved} onChange={setMoved}
      />
      )}
      <AnimatePresence initial={false}>
      {a.moved && regionsForCountry(a.country).length > 1 && (
        <Appear className="ob-subgroup" key="moved">
          {regionsForCountry(a.country).length > 1 && (
            <RegionPicker
              icon="pin"
              label={ONBOARD.you.prevState}
              // Moving within a state changes nothing the calculator prices, so
              // the state you live in now is not offered as where you came from.
              options={regionsForCountry(a.country).filter(([k]) => k !== a.state).map(([k, v]) => ({ value: k, label: v.label }))}
              value={a.prevState} onChange={(v) => set('prevState', v)}
            />
          )}
          <div className="ob-field">
            <span className="ob-label">{ONBOARD.you.moveMonth}</span>
            <label className="ob-fl-field ob-regionsel">
              <span className="sr-only">{ONBOARD.you.moveMonth}</span>
              <select value={a.moveMonth} onChange={(e) => set('moveMonth', e.target.value)}>
                {monthOptions.slice(1).map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </label>
            <span className="ob-note">{ONBOARD.you.moveMonthNote}</span>
          </div>
          <Stepper icon="people" label={ONBOARD.you.prevHousehold} value={a.prevHouseholdSize} min={1} max={10} onChange={setPrevHousehold} />
          <p className="ob-note">
            {move
              ? fill(ONBOARD.you.movedNote, { prev: regionLabel(move.prev.state), prevSpan: move.prev.span, cur: regionLabel(move.cur.state), curSpan: move.cur.span })
              : ONBOARD.you.movedPick}
          </p>
        </Appear>
      )}
      </AnimatePresence>
      <Chips
        icon="building"
        label={ONBOARD.you.dwelling}
        options={[
          { value: 'house', label: ONBOARD.you.dwellingHouse },
          { value: 'apartment', label: ONBOARD.you.dwellingApartment },
        ]}
        value={a.dwelling} onChange={(v) => setA((st) => ({ ...st, dwelling: v, dwellingAnswered: true }))}
      />
      {a.dwelling === 'house' && (
        <Chips
          icon="house"
          label={ONBOARD.you.roof}
          options={[
            { value: true, label: ONBOARD.you.roofYes },
            { value: false, label: ONBOARD.you.roofNo },
          ]}
          value={a.roofOwn} onChange={(v) => setA((st) => ({ ...st, roofOwn: v, dwellingAnswered: true }))}
          note={ONBOARD.you.roofNote}
        />
      )}
    </div>,
    <div key="energy">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.energy.title}</h3>
      </div>
      <p>{move ? ONBOARD.energy.subMoved : ONBOARD.energy.sub}</p>
      {move ? (
        <>
          {homeEnergy({
            title: fill(ONBOARD.energy.homeCur, { place: regionLabel(move.cur.state), span: move.cur.span }),
            presetKey: 'energyPreset', kwhKey: 'kwhQuarter', gasKey: 'gasQuarter', adults: a.householdSize,
          })}
          {homeEnergy({
            title: fill(ONBOARD.energy.homePrev, { place: regionLabel(move.prev.state), span: move.prev.span }),
            presetKey: 'energyPresetPrev', kwhKey: 'kwhQuarterPrev', gasKey: 'gasQuarterPrev', adults: a.prevHouseholdSize,
          })}
        </>
      ) : homeEnergy({ presetKey: 'energyPreset', kwhKey: 'kwhQuarter', gasKey: 'gasQuarter', adults: a.householdSize, note: ONBOARD.energy.presetNote })}
      {!move && <p className="ob-splitnote">{splitNote}</p>}
      <Chips
        icon="leaf"
        label={COUNTRIES[a.country].renewableQuestion}
        options={[
          { value: 'no', label: ONBOARD.energy.gpNo },
          { value: 'unsure', label: ONBOARD.energy.gpUnsure },
          { value: 'half', label: ONBOARD.energy.gpHalf },
          { value: 'full', label: ONBOARD.energy.gpFull },
        ]}
        value={a.gpChoice}
        onChange={(v) => setA((s) => ({ ...s, gpChoice: v, greenpowerPct: v === 'half' ? 50 : v === 'full' ? 100 : 0 }))}
        note={COUNTRIES[a.country].renewableNote}
      />
      {a.gpChoice === 'unsure' && <p className="ob-note">{ONBOARD.energy.gpUnsureNote}</p>}
    </div>,
    <div key="travel">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.travel.title}</h3>
      </div>
      <p>{ONBOARD.travel.sub}</p>
      <SliderField icon="car" label={ONBOARD.travel.car} value={a.carKmWeek} min={0} max={1000} step={5} unit="km / wk"
        onChange={(v) => set('carKmWeek', v)} />
      {a.carKmWeek > 0 && (
        <>
          <Chips
            icon="fuel"
            label={ONBOARD.travel.fuelType}
            options={Object.entries(roadFuelSetFor(a.country)).map(([k, v]) => ({ value: k, label: v.label }))}
            value={a.fuelType} onChange={(v) => set('fuelType', v)}
          />
          {/* Chips, not a stepper: "on average" arithmetic is the visitor's
              least answerable question, and four plain buckets cover it.
              Four or more prices as four; the split only sharpens from there. */}
          <Chips
            icon="people"
            label={ONBOARD.travel.occupancy}
            options={ONBOARD.travel.occupancyChips}
            value={Math.min(a.carOccupancy, 4)}
            onChange={(v) => set('carOccupancy', v)}
            note={ONBOARD.travel.occupancyNote}
          />
        </>
      )}
      <SliderField icon="phone" label={ONBOARD.travel.rideshare} value={a.rideshareWeek} min={0} max={400} step={5} unit="$ / wk"
        onChange={(v) => set('rideshareWeek', v)} />
      <SliderField icon="bus" label={ONBOARD.travel.pt} value={a.ptWeek} min={0} max={250} step={5} unit="$ / wk"
        onChange={(v) => set('ptWeek', v)} />
      {a.ptWeek > 0 && (
        <Chips
          icon="bus"
          label={ONBOARD.travel.ptMix}
          options={ONBOARD.travel.ptMixChips}
          value={a.ptMix} onChange={(v) => set('ptMix', v)}
          note={ONBOARD.travel.ptMixNote}
        />
      )}
      {ptCap && (
        <div className="ob-ptcap">
          <p className="ob-note ob-ptcap-note">
            {ptCap.approx
              ? fill(ONBOARD.travel.ptCapNoteApprox, { state: a.state, label: ptCap.label, cap: ptCap.weekly, asOf: PT_FARE_CAPS_ASOF })
              : fill(ONBOARD.travel.ptCapNoteExact, { state: a.state, label: ptCap.label, cap: ptCap.weekly })}
          </p>
          {a.ptWeek > ptCap.weekly && (
            <div className="ob-ptcap-row">
              <button
                type="button"
                className={'ob-chip' + (a.ptCapOverride ? ' on' : '')}
                aria-pressed={a.ptCapOverride}
                onClick={() => set('ptCapOverride', !a.ptCapOverride)}
              >
                {ONBOARD.travel.ptOverride}
              </button>
              {!a.ptCapOverride && (
                <span className="ob-ptcap-applied">
                  {fill(ptCap.approx ? ONBOARD.travel.ptCapAppliedApprox : ONBOARD.travel.ptCapApplied, { cap: ptCap.weekly })}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>,
    <div key="flights">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.flights.title}</h3>
      </div>
      <p>{ONBOARD.flights.sub}</p>
      {forecast && <p className="ob-optnote">{fill(ONBOARD.flights.upcomingNote, { months: forecast })}</p>}

      <div className="ob-flight-list">
        <span className="ob-label">{ONBOARD.flights.listTitle} ({a.flights.length})</span>
        {!a.flights.length && <p className="ob-none">{ONBOARD.flights.none}</p>}
        <AnimatePresence initial={false}>
        {a.flights.map((fl, i) => (
          <Appear key={fl.key || i}>
          <FlightCard
            fl={fl}
            index={i}
            monthOptions={monthOptions}
            onChange={(next) => updateFlight(i, next)}
            onRemove={() => removeFlight(i)}
            onDuplicate={() => duplicateFlight(i)}
          />
          </Appear>
        ))}
        </AnimatePresence>
      </div>

      <button type="button" className="btn btn-secondary ob-addflight" onClick={() => addFlight()}>
        + {a.flights.length ? ONBOARD.flights.addAnother : ONBOARD.flights.add}
      </button>

      {/* One-tap starts for the routes people actually fly; the card opens
          prefilled and stays fully editable. */}
      <div className="ob-quickadd">
        <span className="ob-quickadd-l">
          {fill(ONBOARD.flights.quickAdd, { city: (airportByCode(homeAirportFor(a.state, a.country)) || {}).city || '' })}
        </span>
        {(POPULAR_DESTS[a.country] || [])
          .filter((code) => code !== homeAirportFor(a.state, a.country))
          .slice(0, 6)
          .map((code) => (
            <button key={code} type="button" className="ob-chip" onClick={() => addFlight(code)}>
              + {(airportByCode(code) || {}).city || code}
            </button>
          ))}
      </div>

      {/* The coarse fallback: count the year's returns instead of naming
          them. Both routes price through the same engine. */}
      <details className="ob-disclose" open={(a.roughDom + a.roughShort + a.roughLong > 0) || undefined}>
        <summary>{ONBOARD.roughFlights.summary}</summary>
        <div className="ob-field">
          <span className="ob-label">{ONBOARD.roughFlights.label}</span>
          <div className="ob-items-grid">
            <Stepper compact label={ONBOARD.roughFlights.dom} value={a.roughDom} min={0} max={99} onChange={(v) => set('roughDom', v)} />
            <Stepper compact label={ONBOARD.roughFlights.short} value={a.roughShort} min={0} max={99} onChange={(v) => set('roughShort', v)} />
            <Stepper compact label={ONBOARD.roughFlights.long} value={a.roughLong} min={0} max={99} onChange={(v) => set('roughLong', v)} />
          </div>
          <span className="ob-note">
            {fill(ONBOARD.roughFlights.note, {
              dom: ROUGH_FLIGHT_KM.dom.toLocaleString(),
              short: ROUGH_FLIGHT_KM.short.toLocaleString(),
              long: ROUGH_FLIGHT_KM.long.toLocaleString(),
            })}
          </span>
        </div>
      </details>

      <Stepper icon="building" label={ONBOARD.flights.otherNights} value={a.hotelNightsOther} min={0} max={365}
        onChange={(v) => set('hotelNightsOther', v)} />
      <p className="ob-note">{ONBOARD.flights.otherNightsNote}</p>

      <details className="ob-disclose">
        <summary>{ONBOARD.flights.sourceSummary}</summary>
        <p>{ONBOARD.flights.sourceBody}</p>
      </details>
    </div>,
    <div key="food">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.food.title}</h3>
      </div>
      <p>{ONBOARD.food.sub}</p>
      <Chips icon="fork" label={ONBOARD.food.diet} options={dietOptions} value={a.dietType} onChange={(v) => set('dietType', v)} />
      <Stepper icon="box" label={ONBOARD.food.parcels} value={a.parcelsMonth} min={0} max={200}
        onChange={(v) => set('parcelsMonth', v)} />
      <Stepper icon="globe" label={ONBOARD.food.intlOrders} value={a.intlOrdersMonth} min={0} max={100}
        onChange={(v) => set('intlOrdersMonth', v)} />
      <p className="ob-note">{ONBOARD.food.intlOrdersNote}</p>
    </div>,
    <div key="advanced">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.advanced.title}</h3>
      </div>
      <p>{ONBOARD.advanced.sub}</p>
      <p className="ob-optnote">{ONBOARD.advanced.optional}</p>
      {/* The skip lives at the top too: nobody should have to scroll a wall
          of optional sliders to find out they can decline it. */}
      <button type="button" className="fp-linkbtn ob-skiptop" onClick={() => { skipAdvanced(); setStep(6); }}>
        {ONBOARD.advanced.skip} →
      </button>
      <Chips
        icon="box"
        label={ONBOARD.advanced.clothingHow}
        options={[
          { value: 'items', label: ONBOARD.advanced.clothingByItems, note: ONBOARD.advanced.clothingByItemsNote },
          { value: 'spend', label: ONBOARD.advanced.clothingBySpend },
        ]}
        value={a.clothingMode} onChange={(v) => set('clothingMode', v)}
      />
      {a.clothingMode === 'items' ? (
        <div className="ob-field">
          <span className="ob-label">{ONBOARD.advanced.clothingItemsLabel}</span>
          {/* Starting presets, so nobody reconstructs a year of shopping from
              memory just to continue; the grid below stays for the nudging. */}
          <div className="ob-chips">
            {ONBOARD.advanced.clothingPresets.options.map((p) => (
              <button key={p.id} type="button" className="ob-chip" onClick={() => setA((s) => ({ ...s, clothingItems: { ...p.items } }))}>
                {p.label}
              </button>
            ))}
          </div>
          <span className="ob-note">{ONBOARD.advanced.clothingPresets.note}</span>
          <div className="ob-items-grid">
            {Object.entries(CLOTHING_ITEMS).map(([k, item]) => (
              <Stepper
                compact key={k} label={item.label} value={a.clothingItems[k]} min={0} max={200}
                onChange={(v) => setA((s) => ({ ...s, clothingItems: { ...s.clothingItems, [k]: v } }))}
              />
            ))}
          </div>
          <span className="ob-note">{ONBOARD.advanced.clothingItemsNote}</span>
        </div>
      ) : (
        <SliderField icon="box" label={ONBOARD.advanced.clothing} value={a.clothingMonth} min={0} max={800} step={10} unit="$ / mo"
          note={ONBOARD.advanced.clothingNote} onChange={(v) => set('clothingMonth', v)} />
      )}
      <SliderField icon="phone" label={ONBOARD.advanced.electronics} value={a.electronicsMonth} min={0} max={800} step={10} unit="$ / mo"
        note={ONBOARD.advanced.electronicsNote} onChange={(v) => set('electronicsMonth', v)} />
      <SliderField icon="book" label={ONBOARD.advanced.entertainment} value={a.entertainmentMonth} min={0} max={800} step={10} unit="$ / mo"
        note={ONBOARD.advanced.entertainmentNote} onChange={(v) => set('entertainmentMonth', v)} />
      <SliderField icon="leaf" label={ONBOARD.advanced.health} value={a.healthMonth} min={0} max={800} step={10} unit="$ / mo"
        note={ONBOARD.advanced.healthNote} onChange={(v) => set('healthMonth', v)} />
      <SliderField icon="globe" label={ONBOARD.advanced.other} value={a.otherGoodsMonth} min={0} max={1500} step={10} unit="$ / mo"
        note={ONBOARD.advanced.otherNote} onChange={(v) => set('otherGoodsMonth', v)} />
      <Chips
        icon="house"
        label={ONBOARD.advanced.homeQuestion}
        options={[
          { value: false, label: ONBOARD.advanced.homeNo, note: ONBOARD.advanced.homeNoNote },
          { value: true, label: ONBOARD.advanced.homeYes },
        ]}
        value={a.homeNewBuild} onChange={(v) => set('homeNewBuild', v)}
        note={ONBOARD.advanced.homeNote}
      />
      {a.homeNewBuild && (
        <SliderField
          icon="building"
          label={fill(ONBOARD.advanced.homeArea, { type: a.dwelling === 'apartment' ? 'apartment' : 'home' })}
          value={a.homeAreaM2} min={0} max={500} step={5} unit="m²"
          note={ONBOARD.advanced.homeAreaNote} onChange={(v) => set('homeAreaM2', v)} />
      )}
      <details className="ob-disclose">
        <summary>{ONBOARD.advanced.sourceSummary}</summary>
        <p>{ONBOARD.advanced.sourceBody}</p>
      </details>
    </div>,
    <div key="done" className="ob-done">
      {/* Deliberately spoiler-free: no number here. The total, its shape and
          its context all belong to the reveal below. */}
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{OB.done.title}</h3>
      </div>
      <p className="ob-done-ready">{OB.done.ready}</p>
      <p>{OB.done.sub}</p>
      <div className="ob-done-ctas">
        <button type="button" className="btn btn-primary fp-btn" onClick={() => onDone(doneProfile, { watch: true })}>{OB.done.watch} →</button>
        <button type="button" className="fp-linkbtn" onClick={() => onDone(doneProfile, { watch: false })}>{OB.done.skip}</button>
      </div>
    </div>,
  ];

  // Trips come second (the easiest big-recall question, and often the biggest
  // category), home energy fourth. The panes keep their authoring order
  // above; this maps it to the step sequence.
  const steps = [panes[0], panes[3], panes[2], panes[1], panes[4], panes[5], panes[6]];

  // The fork pane and the one-screen quick path. Both share the same answer
  // state as the full flow, so switching paths never loses a thing.
  const chooserPane = (
    <div key="chooser">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.chooser.title}</h3>
      </div>
      <p>{ONBOARD.chooser.sub}</p>
      <div className="ob-choicewrap">
        <button type="button" className="ob-choice" onClick={() => chooseMode('express')}>
          <strong>{ONBOARD.chooser.quick}</strong>
          <span>{ONBOARD.chooser.quickNote}</span>
        </button>
        <button type="button" className="ob-choice" onClick={() => chooseMode('full')}>
          <strong>{ONBOARD.chooser.full}</strong>
          <span>{ONBOARD.chooser.fullNote}</span>
        </button>
      </div>
    </div>
  );

  const expressPane = (
    <div key="express">
      <div className="ob-stephead">
        <h3 ref={headRef} tabIndex={-1}>{ONBOARD.express.title}</h3>
      </div>
      <p>{ONBOARD.express.sub}</p>
      <Chips
        icon="globe"
        label={ONBOARD.you.country}
        options={Object.entries(COUNTRIES).map(([k, c]) => ({ value: k, label: c.label }))}
        value={a.country} onChange={setCountry}
      />
      {regionsForCountry(a.country).length > 1 && (
        <RegionPicker
          icon="pin"
          label={COUNTRIES[a.country].regionQuestion || ONBOARD.you.state}
          options={regionsForCountry(a.country).map(([k, v]) => ({ value: k, label: v.label }))}
          value={a.state} onChange={setState}
        />
      )}
      <Stepper icon="people" label={ONBOARD.you.household} value={a.householdSize} min={1} max={10} onChange={setHousehold} />
      <Chips
        icon="house"
        label={ONBOARD.energy.presetLabel}
        options={ENERGY_PRESETS[a.country].map((pr) => ({ value: pr.id, label: pr.label, note: pr.bill }))}
        value={a.energyPreset}
        onChange={(id) => {
          const pr = ENERGY_PRESETS[a.country].find((x) => x.id === id);
          if (pr) setA((s) => ({ ...s, energyPreset: id, kwhQuarter: pr.kwhPerAdult * s.householdSize, gasQuarter: pr.gasPerAdult * s.householdSize }));
        }}
      />
      <Chips icon="fork" label={ONBOARD.food.diet} options={dietOptions} value={a.dietType} onChange={(v) => set('dietType', v)} />
      <SliderField icon="car" label={ONBOARD.travel.car} value={a.carKmWeek} min={0} max={1000} step={5} unit="km / wk"
        onChange={(v) => set('carKmWeek', v)} />
      <div className="ob-field">
        <span className="ob-label">{ONBOARD.roughFlights.label}</span>
        <div className="ob-items-grid">
          <Stepper compact label={ONBOARD.roughFlights.dom} value={a.roughDom} min={0} max={99} onChange={(v) => set('roughDom', v)} />
          <Stepper compact label={ONBOARD.roughFlights.short} value={a.roughShort} min={0} max={99} onChange={(v) => set('roughShort', v)} />
          <Stepper compact label={ONBOARD.roughFlights.long} value={a.roughLong} min={0} max={99} onChange={(v) => set('roughLong', v)} />
        </div>
        <span className="ob-note">
          {fill(ONBOARD.roughFlights.note, {
            dom: ROUGH_FLIGHT_KM.dom.toLocaleString(),
            short: ROUGH_FLIGHT_KM.short.toLocaleString(),
            long: ROUGH_FLIGHT_KM.long.toLocaleString(),
          })}
        </span>
      </div>
      <p className="ob-note">{ONBOARD.express.assumeNote}</p>
      <div className="ob-done-ctas">
        <button type="button" className="btn btn-primary fp-btn" onClick={() => setStep(6)}>{ONBOARD.express.cta} →</button>
        <button type="button" className="fp-linkbtn" onClick={() => chooseMode('full')}>{ONBOARD.express.refine}</button>
      </div>
    </div>
  );

  // Neutral, spoiler-free progress line for the footer: what this step
  // captured, never a tonnes total. Order matches the step sequence.
  const stepStatus = [
    OB.progress.you,
    flightsReady ? fill(OB.progress.flights.some, { n: flightsReady, s: flightsReady > 1 ? 's' : '' }) : OB.progress.flights.none,
    OB.progress.travel,
    OB.progress.energy,
    OB.progress.food,
    OB.progress.advanced,
  ][step];

  const stepMotion = prefersReducedMotion()
    ? {}
    : {
      initial: { opacity: 0, x: 26 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -26 },
      transition: { duration: 0.28, ease: [0.25, 1, 0.5, 1] },
    };

  // Which screen is up, for the colour wash and the one-line kicker: the
  // survey wears the reveal's look, a new colour for every step.
  const screen = mode === null ? 'chooser' : step === 6 ? 'done' : mode === 'express' ? 'express' : String(step);
  const look = OB.screens[screen] || OB.screens.chooser;

  return (
    <div className="ob-scrim ob-dark" data-tone={look.tone} role="dialog" aria-modal="true" aria-label={OB.title}>
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      <div className="ob-head canvas">
        <div className="ob-head-left">
          <span className="ob-title">{OB.title}</span>
          <span className="ob-progress" aria-hidden="true">
            {mode === 'full' && OB.stepLabels.map((s, i) => (
              <span key={s} className={'ob-seg' + (i === step ? ' on' : i < step ? ' done' : '')} title={s} />
            ))}
          </span>
          {/* The same orientation line the dots encode, in words: visible to
              everyone, and announced as the step or path changes. */}
          <span className="ob-stepname" role="status">
            {mode === null ? ''
              : step === 6 ? OB.done.title
                : mode === 'express' ? ONBOARD.express.name
                  : fill(OB.stepOf, { n: step + 1, total: OB.stepLabels.length }) + ' · ' + OB.stepLabels[step]}
          </span>
        </div>
        <button type="button" className="ob-close" aria-label="Close" onClick={onCancel}>×</button>
      </div>

      <div className="ob-body canvas">
        {mode === 'full' && step === 0 && <p className="ob-intro">{OB.intro}</p>}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode === null ? 'chooser' : mode === 'express' && step < 6 ? 'express' : step}
            {...stepMotion}
            className="ob-pane"
          >
            <p className="ob-kick" aria-hidden="true">{look.kicker}</p>
            {mode === null ? chooserPane : mode === 'express' && step < 6 ? expressPane : steps[step]}
            {/* One sourced fact per step: about the world, never about the
                visitor's own numbers, so the reveal keeps its punch. The
                country facts ride the steps where country and energy land. */}
            {mode === 'full' && step < 6 && OB.factsByCountry[a.country][step] && (
              <aside className="ob-fact">
                <span className="ob-fact-k">{OB.factKicker}</span>
                <p>{OB.factsByCountry[a.country][step].text}</p>
                <span className="ob-fact-src">{OB.factsByCountry[a.country][step].src}</span>
              </aside>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {step < 6 && mode !== null && <SwarmMeter answers={a} step={step} />}

      {step < 6 && mode === 'full' && (
        <div className="ob-foot">
          <div className="canvas ob-foot-inner">
            <div className="ob-foot-status">
              <span className="ob-foot-status-t">{stepStatus}</span>
              <span className="ob-foot-note">{OB.keepForReveal}</span>
            </div>
            <div className="ob-foot-btns">
              {/* Step 0 backs out to the path chooser; Escape and the cross
                  still close the whole dialog. */}
              <button type="button" className="fp-linkbtn" onClick={() => (step === 0 ? setMode(null) : setStep(step - 1))}>
                {ONBOARD.back}
              </button>
              {step === 5 ? (
                // The optional step: a prominent Skip that adds nothing, and a
                // primary that carries any detail entered into the reveal.
                <>
                  <button type="button" className="btn btn-secondary ob-skip" onClick={() => { skipAdvanced(); setStep(6); }}>
                    {ONBOARD.advanced.skip}
                  </button>
                  <button type="button" className="btn btn-primary fp-btn" onClick={() => setStep(6)}>
                    {ONBOARD.finish} →
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary fp-btn" onClick={() => setStep(step + 1)}>
                  {ONBOARD.next} →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
