import { Link } from 'react-router-dom';
import AddToCalendarButton from './AddToCalendarButton.jsx';
import MaterialTags from './MaterialTags.jsx';
import StatusBadge from './StatusBadge.jsx';
import StatusTrack from './StatusTrack.jsx';
import { STATUS_HELP, fmtPhone, kg, rs } from '../utils/format.js';

/** One pickup request as a card, for the resident's list. */
export default function RequestItem({ request: r, materials, onCancel }) {
  const canEdit = r.status === 'pending';
  const canRemove = r.status !== 'collected';
  const last = r.statusHistory[r.statusHistory.length - 1];
  return (
    <article className="card req" aria-label={`Request for ${r.zone}, ${r.day}`}>
      <header className="req-head">
        <div>
          <h3>{r.zone}</h3>
          <p className="muted">{r.day}, {r.timeRange}</p>
        </div>
        <StatusBadge status={r.status} />
      </header>
      <StatusTrack status={r.status} history={r.statusHistory} />
      <p className="status-help">{STATUS_HELP[r.status]}{last?.note ? <> · <q>{last.note}</q></> : null}</p>
      <MaterialTags codes={r.materials} materials={materials} label="Materials" />
      <dl className="facts">
        <div><dt>Weight</dt><dd>{kg(r.weight)}</dd></div>
        <div><dt>Est. credit</dt><dd>{rs(r.credit)}</dd></div>
        <div><dt>Phone</dt><dd className="nowrap">{fmtPhone(r.phone)}</dd></div>
        <div className="wide"><dt>Address</dt><dd>{r.address}</dd></div>
      </dl>
      <div className="req-actions">
        {canEdit && <Link className="btn btn-outline" to={`/request/${r.id}/edit`}>Edit</Link>}
        {r.status === 'confirmed' && <AddToCalendarButton request={r} materials={materials} />}
        {canRemove && <button type="button" className="btn btn-danger-outline" onClick={() => onCancel(r)}>{r.status === 'rejected' ? 'Remove' : 'Cancel request'}</button>}
      </div>
    </article>
  );
}
