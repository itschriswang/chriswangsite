import { useEffect, useMemo, useRef, useState } from 'react';
import { Renderer, Program, Geometry, Mesh } from 'ogl';
import { prefersReducedMotion } from '../../utils/media';
import { stencilPoints, drawEmblemDots, drawEmblemParticles, lighten, emblemPartner } from '../lib/emblem';
import { swarmKgPerDot } from '../lib/dots';
import { latticePoints, outlinePoints, shapeMask } from '../lib/halftone';
export { swarmKgPerDot };

// The carbon field: a WebGL particle system where one particle is 10 kg of
// CO2-e, so the audited year is literally on screen as matter. Two modes:
// 'swarm' drifts behind the total reveal, coloured by category, repelled by
// the pointer, and clusters a category when the visitor focuses its chip;
// 'emblem' pulls every particle into the character's stencil. `pulse` (swarm
// only, off by default) adds a slow heartbeat for the hero: a ripple that
// spreads from the centre, swelling and brightening the dots as it passes,
// with the whole disc breathing a few percent. Follows the Aurora house
// rules: RAF pauses off-screen, reduced motion never mounts a loop, context
// is released on unmount.

const VERT = `#version 300 es
in vec2 position;
in vec3 color;
in float size;
in float phase;
uniform vec2 uScale;
uniform float uDpr;
uniform float uTime;
uniform float uPulse;
out vec3 vColor;
out float vPulse;
out vec2 vPos;
void main() {
  vColor = color;
  vPos = position;
  // One slow wave out from the centre (phase is the dot's distance from it).
  // With uPulse at 0 the factors are exactly 1, so the story's field is untouched.
  float w = sin(uTime * 1.6 - phase * 5.0);
  vPulse = 1.0 + uPulse * 0.3 * w;
  gl_PointSize = size * uDpr * (1.0 + uPulse * 0.55 * w);
  gl_Position = vec4(position * uScale, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
in float vPulse;
in vec2 vPos;
uniform float uAlpha;
uniform float uTime;
uniform float uShimmer;
out vec4 fragColor;
void main() {
  float d = distance(gl_PointCoord, vec2(0.5));
  if (d > 0.5) discard;
  float a = min(1.0, smoothstep(0.5, 0.32, d) * uAlpha * vPulse);
  // A band of light sweeping diagonally across a formed emblem, like the
  // foil on a trading card. Off (uShimmer 0) for the swarm.
  float sweep = vPos.x * 0.7 + vPos.y * 0.5 - (mod(uTime * 0.42, 3.6) - 1.8);
  float band = exp(-sweep * sweep * 14.0) * uShimmer;
  vec3 col = mix(vColor, vec3(1.0), band * 0.7);
  fragColor = vec4(col * a, a);
}
`;

// How many particles a field draws. The swarm draws exactly one per
// swarmKgPerDot(); an emblem needs a dense field to read as a solid
// silhouette, so it always gets 1,500 to 2,400 whatever the weight.
export function particleCount(total, mode, small) {
  if (mode === 'emblem') {
    const perKg = Math.round((total * 1000) / 10);
    return Math.max(1500, Math.min(small ? 1800 : 2400, perKg));
  }
  return Math.max(1, Math.round((total * 1000) / swarmKgPerDot(total, small)));
}

// Golden-angle disc: category-contiguous so the swarm forms readable arcs.
function swarmTargets(n, radius) {
  const pts = new Float32Array(n * 2);
  const GA = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const r = radius * Math.sqrt((i + 0.5) / n);
    const a = i * GA;
    pts[i * 2] = Math.cos(a) * r;
    pts[i * 2 + 1] = Math.sin(a) * r;
  }
  return pts;
}

// Category shapes are rasterised once to an alpha mask; the mask is what the
// halftone lattice samples, so cache it per shape object.
const MASKS = new WeakMap();
const maskFor = (shape) => {
  if (!MASKS.has(shape)) {
    const inside = shapeMask(shape);
    MASKS.set(shape, { inside, outline: new Map() });
  }
  return MASKS.get(shape);
};
// Below this many dots a filled silhouette breaks up; the shape is traced as
// an outline instead.
const OUTLINE_BELOW = 220;

export default function CarbonField({
  mode, total, categories = [], stencil = null, hex = '#B5C42B',
  focus = null, shapes = null, alpha = 1, pulse = false, className, fallback = null,
}) {
  const ctnRef = useRef(null);
  const stateRef = useRef({ mode, focus, stencil, hex, shapes, pulse });
  stateRef.current = { mode, focus, stencil, hex, shapes, pulse };
  const [failed, setFailed] = useState(false);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const ctn = ctnRef.current;
    if (!ctn || reduced) return undefined;

    let renderer;
    try {
      renderer = new Renderer({ alpha: true, premultipliedAlpha: true, dpr: Math.min(2, window.devicePixelRatio || 1) });
    } catch { setFailed(true); return undefined; }
    const gl = renderer.gl;
    if (!gl) { setFailed(true); return undefined; }
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.canvas.style.position = 'absolute';
    gl.canvas.style.inset = '0';

    const small = window.innerWidth < 700;
    const N = particleCount(total, mode, small);

    // Category assignment: contiguous blocks proportional to share.
    const catOf = new Uint8Array(N);
    const catHex = categories.length ? categories : [{ hex }];
    {
      let idx = 0;
      const totalShare = catHex.reduce((s, c) => s + (c.share || 1), 0);
      catHex.forEach((c, ci) => {
        const count = ci === catHex.length - 1 ? N - idx : Math.round(((c.share || 1) / totalShare) * N);
        for (let k = 0; k < count && idx < N; k++, idx++) catOf[idx] = ci;
      });
      while (idx < N) catOf[idx++] = catHex.length - 1;
    }

    const pos = new Float32Array(N * 2);
    const vel = new Float32Array(N * 2);
    const target = new Float32Array(N * 2);
    const colors = new Float32Array(N * 3);
    const sizes = new Float32Array(N);
    const seeds = new Float32Array(N);
    const phases = new Float32Array(N);

    const rgb = (c) => {
      const n = parseInt(c.slice(1), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    };
    const setColors = (m) => {
      // An emblem blends from the character's colour to its partner across
      // the shape (read off each particle's target), so the formed figure is
      // iridescent; the swarm keeps one colour per category.
      const a = m === 'emblem' ? rgb(lighten(stateRef.current.hex, 0.28)) : null;
      const b = m === 'emblem' ? rgb(lighten(emblemPartner(stateRef.current.hex), 0.22)) : null;
      for (let i = 0; i < N; i++) {
        let c;
        if (a) {
          const u = Math.min(1, Math.max(0, (target[i * 2] - target[i * 2 + 1]) / 1.8 + 0.5 + (seeds[i] - 0.5) * 0.18));
          c = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        } else {
          c = rgb(lighten(catHex[catOf[i]].hex, 0.35));
        }
        colors[i * 3] = c[0];
        colors[i * 3 + 1] = c[1];
        colors[i * 3 + 2] = c[2];
      }
    };

    const base = swarmTargets(N, 0.72);
    // Dots that are drawing a category shape: they sit still on their lattice
    // point at one even size, so the silhouette reads as a halftone print.
    const shaped = new Uint8Array(N);
    const baseSizes = new Float32Array(N);
    let shapeSpacing = 0;
    let fieldPx = 0;
    const applySizes = () => {
      // Each shaped dot fills about 60% of the gap to its neighbours.
      const d = shapeSpacing && fieldPx ? Math.max(2, Math.min(7, shapeSpacing * (fieldPx / 2) * 0.62)) : 0;
      for (let i = 0; i < N; i++) sizes[i] = shaped[i] && d ? d : baseSizes[i];
    };
    const rebuildTargets = () => {
      const { mode: m, focus: f, stencil: st, shapes: sh } = stateRef.current;
      shaped.fill(0);
      shapeSpacing = 0;
      if (m === 'emblem' && st) {
        const pts = stencilPoints(st, N);
        if (!pts.length) return;
        for (let i = 0; i < N; i++) { target[i * 2] = pts[i].x * 0.78; target[i * 2 + 1] = pts[i].y * 0.78; }
      } else {
        const fi = f ? catHex.findIndex((c) => c.id === f) : -1;
        // A focused category with a known silhouette morphs into it; its
        // particles are counted first so the whole shape gets sketched.
        const shape = fi >= 0 && sh && sh[f] ? sh[f] : null;
        let shapePts = null;
        // A small category draws its shape a little smaller and, below
        // OUTLINE_BELOW dots, as an outline: too few dots to fill a car still
        // trace one. Size then reads as weight too.
        let shapeScale = 0.72;
        if (shape) {
          let count = 0;
          for (let i = 0; i < N; i++) if (catOf[i] === fi) count++;
          shapeScale = 0.72 * Math.max(0.7, Math.min(1, Math.sqrt(count / 420)));
          const m = maskFor(shape);
          if (count < OUTLINE_BELOW) {
            if (!m.outline.has(count)) m.outline.set(count, outlinePoints(shape, m.inside, count));
            shapePts = m.outline.get(count);
          } else {
            shapePts = latticePoints(m.inside, count);
          }
        }
        shapeSpacing = shapePts && shapePts.spacing ? shapePts.spacing * shapeScale : 0;
        let si = 0;
        for (let i = 0; i < N; i++) {
          shaped[i] = 0;
          if (fi >= 0 && catOf[i] === fi && shapePts && shapePts.length) {
            const p = shapePts[si++] || shapePts[0];
            shaped[i] = 1;
            target[i * 2] = p.x * shapeScale;
            target[i * 2 + 1] = p.y * shapeScale;
          } else if (fi >= 0 && catOf[i] === fi) {
            // No silhouette carried: gather into a tight inner disc.
            const a = seeds[i] * Math.PI * 2;
            const r = 0.26 * Math.sqrt((i % 97) / 97);
            target[i * 2] = Math.cos(a) * r;
            target[i * 2 + 1] = Math.sin(a) * r;
          } else if (fi >= 0) {
            // Other categories clear the centre entirely: a filled disc would
            // sit on top of the focused silhouette and hide it, so remap each
            // dot's radius into a ring outside the symbol while keeping its
            // golden-angle bearing (the organic spread survives, the middle
            // opens up for the shape). u: 0 at the disc centre, 1 at its edge.
            const bx = base[i * 2], by = base[i * 2 + 1];
            const r0 = Math.sqrt(bx * bx + by * by);
            const u = Math.min(1, r0 / 0.72);
            const RIN = 0.9, ROUT = 1.12;
            const rn = Math.sqrt(RIN * RIN + u * u * (ROUT * ROUT - RIN * RIN));
            const ang = r0 > 1e-4 ? Math.atan2(by, bx) : seeds[i] * Math.PI * 2;
            target[i * 2] = Math.cos(ang) * rn;
            target[i * 2 + 1] = Math.sin(ang) * rn;
          } else {
            target[i * 2] = base[i * 2];
            target[i * 2 + 1] = base[i * 2 + 1];
          }
        }
      }
    };

    for (let i = 0; i < N; i++) {
      seeds[i] = (i * 0.618033) % 1;
      const a = seeds[i] * Math.PI * 2;
      pos[i * 2] = Math.cos(a) * (1.4 + seeds[i]);
      pos[i * 2 + 1] = Math.sin(a) * (1.4 + ((i * 0.754877) % 1));
      sizes[i] = 2.2 + seeds[i] * 2.6;
      baseSizes[i] = sizes[i];
      // Distance from the disc's centre (0 to 1) sets when the pulse reaches
      // the dot; a little of its seed breaks the rings up.
      const bx = base[i * 2], by = base[i * 2 + 1];
      phases[i] = (Math.sqrt(bx * bx + by * by) / 0.72) * 0.85 + seeds[i] * 0.15;
    }
    rebuildTargets();
    setColors(mode);

    let geometry, program;
    try {
      geometry = new Geometry(gl, {
      position: { size: 2, data: pos, usage: gl.DYNAMIC_DRAW },
      color: { size: 3, data: colors },
      size: { size: 1, data: sizes },
      phase: { size: 1, data: phases },
    });
    program = new Program(gl, {
      vertex: VERT, fragment: FRAG,
      uniforms: {
        uScale: { value: [1, 1] },
        uDpr: { value: Math.min(2, window.devicePixelRatio || 1) },
        uAlpha: { value: alpha },
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uShimmer: { value: mode === 'emblem' ? 1 : 0 },
      },
      transparent: true, depthTest: false,
    });
    } catch {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setFailed(true);
      return undefined;
    }
    const mesh = new Mesh(gl, { geometry, program, mode: gl.POINTS });
    ctn.appendChild(gl.canvas);

    const resize = () => {
      const w = ctn.offsetWidth, h = ctn.offsetHeight;
      if (!w || !h) return;
      // devicePixelRatio changes when the window crosses monitors: the
      // renderer's dpr and the point-size uniform must move together or
      // points render at the wrong size.
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.dpr = dpr;
      program.uniforms.uDpr.value = dpr;
      renderer.setSize(w, h);
      // Keep the field square-ish so emblems never stretch.
      program.uniforms.uScale.value = w > h ? [h / w, 1] : [1, w / h];
      fieldPx = Math.min(w, h);
      applySizes();
      geometry.attributes.size.needsUpdate = true;
    };
    resize();
    window.addEventListener('resize', resize);

    // Pointer in field units (matches uScale mapping).
    const pointer = { x: 0, y: 0, on: false };
    const onMove = (e) => {
      const r = ctn.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
      const [sx, sy] = program.uniforms.uScale.value;
      pointer.x = nx / sx;
      pointer.y = ny / sy;
      pointer.on = true;
    };
    const onLeave = () => { pointer.on = false; };
    ctn.addEventListener('pointermove', onMove);
    ctn.addEventListener('pointerdown', onMove);
    ctn.addEventListener('pointerleave', onLeave);

    let lastSig = mode + '|' + (focus || '') + '|' + hex;
    let raf = 0;
    let intersecting = false;
    let inView = false;
    let lastT = 0;
    const syncInView = () => {
      inView = intersecting && !document.hidden;
      if (inView && !raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const tick = (t) => {
      raf = inView ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
      lastT = t;
      const { mode: m, focus: f, hex: hx, pulse: pl } = stateRef.current;
      const sig = m + '|' + (f || '') + '|' + hx;
      if (sig !== lastSig) {
        lastSig = sig; rebuildTargets(); setColors(m); applySizes();
        geometry.attributes.color.needsUpdate = true;
        geometry.attributes.size.needsUpdate = true;
      }
      program.uniforms.uShimmer.value = m === 'emblem' ? 1 : 0;

      const spring = m === 'emblem' ? 4.2 : f ? 2.8 : 1.6;
      // Damping and the position step are per 60Hz frame, scaled by the
      // frame's real length, so the field moves at one speed on a 60Hz or a
      // 120Hz screen.
      const fr = dt * 60;
      const damp = Math.pow(m === 'emblem' ? 0.86 : 0.92, fr);
      const time = t * 0.001;
      const beat = pl && m !== 'emblem' && !f;
      program.uniforms.uTime.value = time;
      program.uniforms.uPulse.value = beat ? 1 : 0;
      // The hero's disc breathes with its ripple, a few percent; a formed
      // emblem breathes too, a slow two-percent swell.
      const breathe = beat ? 1 + 0.04 * Math.sin(time * 1.6) : m === 'emblem' ? 1 + Math.sin(time * 1.3) * 0.02 : 1;
      for (let i = 0; i < N; i++) {
        const ix = i * 2, iy = ix + 1;
        let ax = (target[ix] * breathe - pos[ix]) * spring;
        let ay = (target[iy] * breathe - pos[iy]) * spring;
        // Gentle organic wobble, calmer once an emblem or a shape has formed.
        // The pulsing hero field drifts least, so it holds its disc and the ripple does the moving.
        const w = shaped[i] ? 0.012 : m === 'emblem' ? 0.05 : f ? 0.08 : pl ? 0.05 : 0.22;
        ax += Math.sin(time * (0.6 + seeds[i]) + seeds[i] * 40) * w;
        ay += Math.cos(time * (0.5 + seeds[i]) + seeds[i] * 60) * w;
        if (pointer.on) {
          const dx = pos[ix] - pointer.x, dy = pos[iy] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.16 && d2 > 0.00001) {
            const push = (0.16 - d2) * 26;
            ax += (dx / Math.sqrt(d2)) * push;
            ay += (dy / Math.sqrt(d2)) * push;
          }
        }
        vel[ix] = (vel[ix] + ax * dt) * damp;
        vel[iy] = (vel[iy] + ay * dt) * damp;
        pos[ix] += vel[ix] * fr;
        pos[iy] += vel[iy] * fr;
      }
      geometry.attributes.position.needsUpdate = true;
      renderer.render({ scene: mesh });
    };

    // The observer's guaranteed initial callback starts the loop, so a field
    // mounted below the fold never spins a hidden WebGL loop; without
    // IntersectionObserver the loop starts directly.
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { intersecting = e.isIntersecting; });
        syncInView();
      });
      io.observe(ctn);
    } else {
      intersecting = true;
      syncInView();
    }
    const onVis = () => syncInView();
    document.addEventListener('visibilitychange', onVis);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', resize);
      ctn.removeEventListener('pointermove', onMove);
      ctn.removeEventListener('pointerdown', onMove);
      ctn.removeEventListener('pointerleave', onLeave);
      if (gl.canvas.parentNode === ctn) ctn.removeChild(gl.canvas);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
    // Rebuild only when the audit itself changes; mode and focus flow
    // through stateRef without tearing the context down. Invariant: the
    // categories array and stencil identity only change together with the
    // audit (Story remounts on voice switch via key), so they are read
    // through stateRef instead of deps; adding the array itself to deps
    // would tear the context down on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, reduced]);

  if (reduced || failed) {
    return <div className={className} aria-hidden="true">{fallback}</div>;
  }
  return <div className={className} ref={ctnRef} aria-hidden="true" />;
}

// Static dot-matrix emblem: the reduced-motion and no-WebGL face of a
// character, and the badge used on the dashboard and in onboarding.
export function EmblemDots({ stencil, hex, color2 = null, size = 120, className, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);
    // Large enough to read as matter: drawn as particles, like the live
    // field. Small badges keep the tidy dot grid, which reads at 30px.
    if (size >= 120) drawEmblemParticles(ctx, stencil, { x: 0, y: 0, size, color: hex, color2, n: Math.round(size * 7) });
    else drawEmblemDots(ctx, stencil, { x: 0, y: 0, size, color: hex, color2 });
  }, [stencil, hex, color2, size]);
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    />
  );
}

// The still face of the swarm for reduced motion and for browsers without
// WebGL: the same golden-angle disc, category by category in contiguous
// blocks, so the arcs read the same way the live field's do.
export function SwarmDots({ categories, count = 260, className }) {
  const dots = useMemo(() => {
    const cats = categories.length ? categories : [{ hex: '#B5C42B', share: 1 }];
    const totalShare = cats.reduce((sum, c) => sum + (c.share || 1), 0);
    const GA = Math.PI * (3 - Math.sqrt(5));
    const out = [];
    let ci = 0, left = Math.round(((cats[0].share || 1) / totalShare) * count);
    for (let i = 0; i < count; i++) {
      while (left <= 0 && ci < cats.length - 1) { ci++; left = Math.round(((cats[ci].share || 1) / totalShare) * count); }
      left--;
      const r = 36 * Math.sqrt((i + 0.5) / count);
      const a = i * GA;
      const seed = (i * 0.618033) % 1;
      out.push({ x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r, r: 0.5 + seed * 0.6, hex: lighten(cats[ci].hex, 0.35) });
    }
    return out;
  }, [categories, count]);
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {dots.map((d, i) => <circle key={i} cx={d.x.toFixed(2)} cy={d.y.toFixed(2)} r={d.r.toFixed(2)} fill={d.hex} opacity="0.8" />)}
    </svg>
  );
}
