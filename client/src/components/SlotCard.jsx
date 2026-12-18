import { Link } from 'react-router-dom';

export function SlotSkeleton() {
  return <div className="card slot skeleton" aria-hidden="true"><i /><i /><i /><i /></div>;
}

export default function SlotCard({ slot, materials, user }) {
  const full = slot.spaceLeft === 0;
  const isCoordinator = user?.role === 'coordinator';
  return (
    <article className="card slot" aria-label={`${slot.zone}, ${slot.day} ${slot.timeRange}`}>
      <h3>{slot.zone}</h3>
      <p className="muted">{slot.day}, {slot.timeRange} · max {slot.maxKg} kg per request</p>
      <ul className="tags" aria-label="Accepted materials">
        {slot.materials.map((m) => <li key={m} className="tag">{materials?.[m]?.label ?? m}</li>)}
      </ul>
      <p className={`space ${full ? 'is-full' : ''}`}>
        {full ? 'Fully booked' : `${slot.spaceLeft} of ${slot.capacity} places left`}
      </p>
      <progress className={full ? 'tone-red' : ''} value={slot.booked} max={slot.capacity} aria-label={`${slot.booked} of ${slot.capacity} places booked`} />
      {isCoordinator ? (
        <Link className="btn btn-outline" to={`/coordinator/slots?edit=${slot.id}`}>Edit this slot</Link>
      ) : full ? (
        <button type="button" className="btn btn-primary" disabled>Slot full</button>
      ) : (
        <Link className="btn btn-primary" to={`/request?slot=${slot.id}`}>Request this slot</Link>
      )}
    </article>
  );
}
