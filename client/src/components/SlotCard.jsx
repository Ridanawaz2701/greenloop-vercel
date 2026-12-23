import { Link } from 'react-router-dom';
import MaterialTags from './MaterialTags.jsx';
import PlaceMeter from './PlaceMeter.jsx';

export function SlotSkeleton() {
  return <div className="slot skeleton" aria-hidden="true"><i /><i /><i /></div>;
}

/** One line of the weekly timetable. */
export default function SlotCard({ slot, materials, user }) {
  const full = slot.spaceLeft === 0;
  const isCoordinator = user?.role === 'coordinator';
  return (
    <article className={`slot ${full ? 'is-full-slot' : ''}`} aria-label={`${slot.zone}, ${slot.day} ${slot.timeRange}`}>
      <p className="slot-time">{slot.timeRange}</p>
      <div className="slot-what">
        <h3>{slot.zone}</h3>
        <MaterialTags codes={slot.materials} materials={materials} label="Accepted materials" />
      </div>
      <div className="slot-places">
        <p className={`space ${full ? 'is-full' : ''}`}>
          {full ? 'Fully booked' : `${slot.spaceLeft} of ${slot.capacity} places left`}
        </p>
        <PlaceMeter booked={slot.booked} capacity={slot.capacity} />
        <p className="muted small">Up to {slot.maxKg} kg per request</p>
      </div>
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
