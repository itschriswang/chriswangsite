// A headline with one word picked out in the accent colour. It used to split
// into letters that sprang up on scroll; the site no longer animates its
// headings, so this is now plain text with the accent word wrapped.
export default function SplitText({ text, as = 'span', className, accentIndex = -1, style }) {
  const Tag = as;
  const words = String(text).split(' ');
  return (
    <Tag className={className} style={style}>
      {words.map((w, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {i === accentIndex ? <span style={{ color: 'var(--split-accent, var(--accent-ink))' }}>{w}</span> : w}
        </span>
      ))}
    </Tag>
  );
}
