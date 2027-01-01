import { useEffect, useRef } from 'react';
import { EXPERIENCE, EDUCATION, EXPERIENCE_INTRO } from '../data/content';
import SplitText from './SplitText';
import { prefersReducedMotion } from '../utils/media';

export default function Experience() {
  const tlRef = useRef(null);
  const fillRef = useRef(null);
  const entryRefs = useRef([]);
  const nodeRefs = useRef([]);

  // The rail draws with scroll; nodes ignite as the fill passes them.
  useEffect(() => {
    const tl = tlRef.current;
    const fill = fillRef.current;
    if (!tl || !fill) return;
    const reduced = prefersReducedMotion();
    const entries = entryRefs.current.filter(Boolean);
    const nodes = nodeRefs.current.filter(Boolean);
    const marks = [...EXPERIENCE, EDUCATION];
    let railLen = 1;

    // Paint the rail so every node sits on its own employer's colour: each
    // stretch holds that colour for the first part of the way to the next
    // node, then blends into the next employer's colour, arriving at full
    // strength exactly on the next node. The blend runs in OKLCH, which keeps
    // it bright (green to red passes through gold, not brown); a browser that
    // cannot interpolate in OKLCH keeps the plain sRGB blend set first.
    const HOLD = 0.55;
    function paintRail() {
      const pcts = entries.map((en) => {
        const pt = parseFloat(getComputedStyle(en).paddingTop) || 0;
        const center = en.offsetTop + pt + 2;
        return Math.max(0, Math.min(100, (center / railLen) * 100));
      });
      if (pcts.length !== marks.length) return;
      const stops = [];
      marks.forEach((m, i) => {
        const c = `var(--${m.clr})`;
        const at = pcts[i];
        if (i === 0) stops.push(`${c} 0%`);
        stops.push(`${c} ${at.toFixed(1)}%`);
        if (i + 1 < marks.length) stops.push(`${c} ${(at + (pcts[i + 1] - at) * HOLD).toFixed(1)}%`);
        else stops.push(`${c} 100%`);
      });
      const list = stops.join(', ');
      fill.style.background = `linear-gradient(180deg, ${list})`;
      fill.style.background = `linear-gradient(in oklch 180deg, ${list})`;
    }

    let tops = [];
    function layout() {
      railLen = Math.max(1, tl.offsetHeight - 8);
      tops = entries.map((en) => en.offsetTop);
      entries.forEach((en, i) => {
        const pt = parseFloat(getComputedStyle(en).paddingTop) || 0;
        if (nodes[i]) nodes[i].style.top = (en.offsetTop + pt + 2) + 'px';
      });
      paintRail();
    }
    function update() {
      const r = tl.getBoundingClientRect();
      let h = window.innerHeight * 0.66 - r.top;
      h = reduced ? railLen : Math.max(0, Math.min(railLen, h));
      fill.style.clipPath = 'inset(0 0 ' + ((1 - h / railLen) * 100).toFixed(2) + '% 0)';
      // Offsets are read once in layout(), so the scroll loop only writes.
      nodes.forEach((n, i) => { n.classList.toggle('lit', tops[i] + 12 <= h); });
    }
    let tick = false;
    const onScroll = () => { if (!tick) { requestAnimationFrame(() => { update(); tick = false; }); tick = true; } };
    const onResize = () => { layout(); update(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    layout(); update();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); };
  }, []);

  // entries = experience entries + education block (in DOM order)
  const allMarks = [...EXPERIENCE, EDUCATION];

  return (
    <section id="experience">
      <div className="canvas">
        <h2 className="display sec-title">
          <SplitText text={EXPERIENCE_INTRO.title} accentIndex={EXPERIENCE_INTRO.titleAccent} />
        </h2>

        <div className="exp-body">
        <div className="exp-timeline" ref={tlRef}>
          <div className="exp-rail-fill" ref={fillRef} aria-hidden="true" />

          {EXPERIENCE.map((exp, ei) => (
            <div className="exp-entry" key={exp.org} style={{ '--ec': 'var(--' + (exp.clr || 'matcha') + ')' }} ref={(el) => (entryRefs.current[ei] = el)}>
              <div className="exp-hd">
                <div>
                  {exp.logo
                    ? <img className={'exp-logo ' + exp.logoClass} src={exp.logo} alt={exp.org} width={exp.logoW} height={exp.logoH} loading="lazy" decoding="async" />
                    : <div className="exp-eyebrow">{exp.eyebrow}</div>}
                  {/* A logo already reads as the name, so the name is set in text only
                      where there is no logo. Screen readers get it from the alt. */}
                  {!exp.logo && <div className="exp-org-name">{exp.org}</div>}
                  <div className="exp-dept">{exp.dept}</div>
                  {exp.note && <div className="exp-note">{exp.note}</div>}
                </div>
                <div className="exp-meta">
                  {exp.roles.map((r, i) => (
                    <div className="exp-meta-row" key={i}>
                      <span className="exp-role-title">{r.title}</span>
                      <span className="exp-date">{r.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {/* Education uses the same entry layout as the roles above so it reads
              as part of the same timeline, not an isolated card. */}
          <div className="exp-entry exp-entry-edu" style={{ '--ec': 'var(--' + (EDUCATION.clr || 'matcha') + ')' }} ref={(el) => (entryRefs.current[EXPERIENCE.length] = el)}>
            <div className="exp-hd">
              <div>
                <div className="exp-eyebrow">{EXPERIENCE_INTRO.education}</div>
                <div className="exp-org-name">{EDUCATION.org}</div>
                <div className="exp-dept">{EDUCATION.dept}</div>
              </div>
              <div className="exp-meta">
                {EDUCATION.roles.map((r, i) => (
                  <div className="exp-meta-row" key={i}>
                    <span className="exp-role-title">{r.title}</span>
                    {r.date && <span className="exp-date">{r.date}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Nodes, one per entry + education, positioned in layout effect. */}
          {allMarks.map((m, i) => (
            <div
              key={i}
              className="exp-node"
              aria-hidden="true"
              ref={(el) => (nodeRefs.current[i] = el)}
              style={{ '--nclr': 'var(--' + (m.clr || 'matcha') + ')' }}
            >
              <span>{m.mark}</span>
            </div>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}
