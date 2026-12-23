/** Places in a slot: one block per place, filled when booked. Large slots use a normal progress bar. */
export default function PlaceMeter({ booked, capacity }) {
  const label = `${booked} of ${capacity} places booked`;
  if (capacity > 16) return <progress className={booked >= capacity ? 'tone-red' : ''} value={booked} max={capacity} aria-label={label} />;
  return (
    <div className="places" role="img" aria-label={label}>
      {Array.from({ length: capacity }, (_, i) => <i key={i} className={i < booked ? 'is-taken' : ''} />)}
    </div>
  );
}
