/** Horizontal bars built from accessible <progress> elements (no inline styles, no chart library). */
export default function BarList({ title, items, empty = 'No data yet.' }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <section className="card barlist" aria-label={title}>
      <h3>{title}</h3>
      {items.length === 0 ? <p className="muted">{empty}</p> : (
        <ul>
          {items.map((i) => (
            <li key={i.label}>
              <span className="bar-label">{i.label}</span>
              <progress value={i.value} max={max} aria-label={`${i.label}: ${i.text}`} className={i.tone ? `tone-${i.tone}` : ''} />
              <span className="bar-text">{i.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
