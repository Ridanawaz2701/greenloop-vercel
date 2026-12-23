import { useToast } from '../context/ToastContext.jsx';
import { buildIcs, downloadIcs } from '../utils/calendar.js';

/** Shown on confirmed requests: downloads the pickup as a calendar event with a reminder. */
export default function AddToCalendarButton({ request, materials }) {
  const toast = useToast();

  function save() {
    const ics = buildIcs(request, materials);
    if (!ics) { toast.show('This pickup time could not be added to a calendar.', 'error'); return; }
    downloadIcs(ics);
    toast.show('Calendar file downloaded. Open it to save the pickup with a 1-hour reminder.');
  }

  return <button type="button" className="btn btn-outline" onClick={save}>Add to calendar</button>;
}
