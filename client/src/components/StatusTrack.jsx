import { STATUS_LABEL, shortDate } from '../utils/format.js';

const NEXT = { pending: ['confirmed', 'collected'], confirmed: ['collected'] };

/** Where a request stands: steps already reached (with their date), then the ones still to come. */
export default function StatusTrack({ status, history }) {
  return (
    <ol className="track" aria-label="Status history">
      {history.map((h, i) => (
        <li key={i} className={`is-done t-${h.status}`}><span>{STATUS_LABEL[h.status] ?? h.status}</span> <time dateTime={h.at}>{shortDate(h.at)}</time></li>
      ))}
      {(NEXT[status] ?? []).map((s) => <li key={s}><span>{STATUS_LABEL[s]}</span> <small>to come</small></li>)}
    </ol>
  );
}
