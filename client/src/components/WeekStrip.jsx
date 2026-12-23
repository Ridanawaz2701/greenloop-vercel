import { useState } from 'react';
import { Truck } from './Street.jsx';

export const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * The collection week as buttons: shows the open places per day and filters the list by day. Press again to clear.
 * The truck stands on the chosen day, or on today.
 */
export default function WeekStrip({ slots, value, onChange, today = new Date().getDay() }) {
  const stop = value ? WEEK.indexOf(value) : Math.max(0, today - 1);   // Sunday: wait at Monday
  const [truck, setTruck] = useState({ stop, left: false });
  if (truck.stop !== stop) setTruck({ stop, left: stop < truck.stop });   // face the way it drives

  return (
    <div className="week-wrap">
      <div className={`truck-spot at-${stop} ${truck.left ? 'to-left' : ''}`}><Truck /></div>
      <div className="week" role="group" aria-label="Filter by collection day">
        {WEEK.map((day, i) => {
          const ofDay = slots?.filter((s) => s.day === day);
          const open = ofDay?.reduce((sum, s) => sum + s.spaceLeft, 0);
          let text = '…';
          if (ofDay) text = ofDay.length === 0 ? 'None' : open === 0 ? 'Full' : <><b>{open}</b> open</>;
          return (
            <button key={day} type="button" aria-label={ofDay ? `${day}, ${open} places open` : day} className={`week-day ${open ? '' : 'is-closed'}`} aria-pressed={value === day} onClick={() => onChange(value === day ? '' : day)}>
              <span className="week-name">{day.slice(0, 3)}<span className="week-rest">{day.slice(3)}</span>{today === i + 1 && <em> today</em>}</span>
              <span className="week-open">{text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
