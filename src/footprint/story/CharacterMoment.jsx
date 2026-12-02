import { motion } from 'framer-motion';
import CarbonField, { EmblemDots } from './CarbonField';
import { prefersReducedMotion } from '../../utils/media';
import { CHARACTER_ST, fill } from '../data/storyCopy';
import { BADGE } from '../data/characters';
import { lighten, emblemPartner } from '../lib/emblem';

// Reduced motion: the hidden state is already the visible one.
const RM = prefersReducedMotion();
const rise = {
  hidden: RM ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.09, ease: [0.25, 1, 0.5, 1] },
  }),
};
const inView = { once: true, margin: '-15% 0px' };

// The verdict, in the slot a music recap gives its "sound status": the
// audit's particles pull into the character's emblem, and the name lands
// under it. How the label is worked out (the three readings and the twelve
// results) lives on the method page, not here.
export default function CharacterMoment({ d, voice, character }) {
  const accent = lighten(character.hex, 0.25);
  return (
    <section
      className="st-moment st-character"
      id="st-character"
      data-tone="char"
      style={{ '--char': accent }}
      aria-label="Your status"
    >
      <div className="st-glow" aria-hidden="true"><i /><i /><i /></div>
      <motion.div className="st-col" initial="hidden" whileInView="visible" viewport={inView}>
        <motion.p className="st-k" variants={rise}>{CHARACTER_ST.kicker[voice]}</motion.p>
        <motion.h2 className="st-h st-h-xl st-char-name" variants={rise} custom={1}>{character.name}</motion.h2>
        <motion.div className="st-char-field" variants={rise} custom={2}>
          <CarbonField
            mode="emblem"
            total={d.total}
            stencil={character.stencil}
            hex={character.hex}
            className="st-field"
            fallback={<EmblemDots stencil={character.stencil} hex={accent} color2={lighten(emblemPartner(character.hex), 0.22)} size={200} className="st-char-static" />}
          />
        </motion.div>
        <motion.p className="st-p st-strong" variants={rise} custom={3}>{character.tagline}</motion.p>
        <motion.p className="st-p" variants={rise} custom={4}>{character.line}</motion.p>
        {d.ranked && d.ranked[0] && (
          <motion.p className="st-p st-char-hook" variants={rise} custom={5}>
            {fill(CHARACTER_ST.hook[voice], { label: d.ranked[0].label.toLowerCase() })}
          </motion.p>
        )}
        {character.badge && (
          <motion.div className="st-char-badge" variants={rise} custom={6}>
            <EmblemDots stencil={BADGE.stencil} hex={lighten(BADGE.hex, 0.3)} size={30} />
            <span><em>{CHARACTER_ST.badge.kicker}.</em> <strong>{BADGE.name}.</strong> {CHARACTER_ST.badge.note}</span>
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}
