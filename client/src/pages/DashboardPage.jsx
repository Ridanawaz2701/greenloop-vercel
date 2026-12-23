import { useState } from 'react';
import { endpoints } from '../api/client.js';
import { useAsync, useDebounce } from '../hooks/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import BarList from '../components/BarList.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ExportCsvButton from '../components/ExportCsvButton.jsx';
import StatCard from '../components/StatCard.jsx';
import StateBox, { RetryButton } from '../components/StateBox.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { STATUS_LABEL, fmtPhone, kg, rs, shortDate } from '../utils/format.js';

const ACTIONS = {
  pending: [{ to: 'confirmed', label: 'Confirm', cls: 'btn-primary' }, { to: 'rejected', label: 'Reject', cls: 'btn-danger-outline' }],
  confirmed: [{ to: 'collected', label: 'Mark collected', cls: 'btn-primary' }, { to: 'rejected', label: 'Reject', cls: 'btn-danger-outline' }],
};
const DIALOG = {
  confirmed: { title: 'Confirm this pickup?', label: 'Confirm', danger: false },
  collected: { title: 'Mark this pickup as collected?', label: 'Mark collected', danger: false },
  rejected: { title: 'Reject this request?', label: 'Reject', danger: true },
};

export default function DashboardPage() {
  const toast = useToast();
  const [f, setF] = useState({ status: '', zone: '', q: '', page: 1 });
  const q = useDebounce(f.q.trim(), 300);
  const [action, setAction] = useState(null);   // { request, to }
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [dlgError, setDlgError] = useState('');

  const meta = useAsync((s) => endpoints.meta(s), []);
  const summary = useAsync((s) => endpoints.summary(s), []);
  const list = useAsync((s) => endpoints.requests({ status: f.status, zone: f.zone, q, page: f.page, limit: 8 }, s), [f.status, f.zone, q, f.page]);

  const change = (patch) => setF((p) => ({ ...p, page: 1, ...patch }));
  const st = summary.data?.stats;

  async function perform() {
    setBusy(true); setDlgError('');
    try {
      await endpoints.setStatus(action.request.id, { status: action.to, note });
      toast.show(`Request marked ${action.to}.`);
      setAction(null); setNote('');
      list.reload(); summary.reload();
    } catch (err) {
      setDlgError(err.message);
      if (err.status === 409) { list.reload(); summary.reload(); }   // someone else changed it: show the fresh state
    } finally { setBusy(false); }
  }

  const rows = list.data?.requests ?? [];

  return (
    <>
      <div className="page-head"><h1>Coordinator dashboard</h1></div>

      {summary.error && !st ? (
        <StateBox kind="error" title="We could not load the summary" message={summary.error.message} action={<RetryButton onClick={summary.reload} />} />
      ) : !st ? (
        <StateBox kind="loading" title="Loading the summary…" />
      ) : (
        <>
          <section className="stats" aria-label="Summary">
            <StatCard label="Needs review" value={st.needsReview} tone={st.needsReview ? 'amber' : undefined} note="pending requests" />
            <StatCard label="All requests" value={st.totalRequests} />
            <StatCard label="Collected" value={kg(st.kgCollected)} note={`${st.counts.collected} pickups`} tone="green" />
            <StatCard label="Credit issued" value={rs(st.creditIssued)} note="for collected pickups" />
          </section>
          <section className="charts">
            <BarList title="Requests by status" items={Object.entries(st.counts).map(([k, v]) => ({ label: STATUS_LABEL[k], value: v, text: String(v), tone: k }))} />
            <BarList title="Material volume (kg)" empty="No requests yet." items={st.byMaterial.map((m) => ({ label: m.label, value: m.kg, text: `${m.kg} kg` }))} />
            <BarList title="Places taken by zone" items={st.zones.map((z) => ({ label: z.zone, value: z.booked, text: `${z.booked}/${z.capacity}`, tone: z.spaceLeft === 0 ? 'rejected' : undefined }))} />
          </section>
        </>
      )}

      <div className="page-head">
        <h2 className="section-title">Requests</h2>
        <ExportCsvButton filters={{ status: f.status, zone: f.zone, q }} materials={meta.data?.materials} disabled={rows.length === 0} />
      </div>
      <form className="card filters filters-req" role="search" aria-label="Filter requests" onSubmit={(e) => e.preventDefault()}>
        <div className="field"><label htmlFor="r-q">Search</label>
          <input id="r-q" type="search" placeholder="Name, phone, address" value={f.q} onChange={(e) => change({ q: e.target.value })} /></div>
        <div className="field"><label htmlFor="r-status">Status</label>
          <select id="r-status" value={f.status} onChange={(e) => change({ status: e.target.value })}>
            <option value="">Any status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <div className="field"><label htmlFor="r-zone">Zone</label>
          <select id="r-zone" value={f.zone} onChange={(e) => change({ zone: e.target.value })}>
            <option value="">All zones</option>
            {meta.data?.zones.map((z) => <option key={z}>{z}</option>)}
          </select></div>
        <button type="button" className="btn btn-outline" onClick={() => setF({ status: '', zone: '', q: '', page: 1 })}>Reset filters</button>
      </form>

      {list.error && !list.data ? (
        <StateBox kind="error" title="We could not load the requests" message={list.error.message} action={<RetryButton onClick={list.reload} />} />
      ) : list.loading && !list.data ? (
        <StateBox kind="loading" title="Loading requests…" />
      ) : rows.length === 0 ? (
        <StateBox kind="empty" title="No requests match these filters" message="Change the status or zone, or reset the filters." />
      ) : (
        <>
          <p className="result-count" role="status">{list.data.total} request{list.data.total === 1 ? '' : 's'} · page {list.data.page} of {list.data.pages}</p>
          <div className={`table-wrap card ${list.loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead><tr><th>Resident</th><th>Slot</th><th>Load</th><th>Credit</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td data-label="Resident"><div><b>{r.name}</b><br /><span className="muted small">{r.user?.email} · {fmtPhone(r.phone)}</span></div></td>
                    <td data-label="Slot"><div>{r.zone}<br /><span className="muted small">{r.day} {r.timeRange}</span></div></td>
                    <td data-label="Load"><div>{kg(r.weight)}<br /><span className="muted small">{r.materials.map((m) => meta.data?.materials[m]?.label ?? m).join(', ')}</span></div></td>
                    <td data-label="Credit"><div>{rs(r.credit)}</div></td>
                    <td data-label="Status"><div><StatusBadge status={r.status} /><br /><span className="muted small">{shortDate(r.updatedAt)}</span></div></td>
                    <td className="actions">
                      {(ACTIONS[r.status] ?? []).map((a) => (
                        <button key={a.to} type="button" className={`btn btn-sm ${a.cls}`} onClick={() => { setNote(''); setDlgError(''); setAction({ request: r, to: a.to }); }}>{a.label}</button>
                      ))}
                      {!ACTIONS[r.status] && <span className="muted small">Final</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.data.pages > 1 && (
            <nav className="pager" aria-label="Pages">
              <button type="button" className="btn btn-outline" disabled={f.page <= 1} onClick={() => setF((p) => ({ ...p, page: p.page - 1 }))}>Previous</button>
              <span>Page {list.data.page} of {list.data.pages}</span>
              <button type="button" className="btn btn-outline" disabled={f.page >= list.data.pages} onClick={() => setF((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </nav>
          )}
        </>
      )}

      {action && (
        <ConfirmDialog title={DIALOG[action.to].title} danger={DIALOG[action.to].danger} confirmLabel={DIALOG[action.to].label}
          message={`${action.request.name} · ${action.request.zone}, ${action.request.day} ${action.request.timeRange} · ${kg(action.request.weight)}`}
          busy={busy} error={dlgError} onConfirm={perform} onCancel={() => setAction(null)}>
          <div className="field">
            <label htmlFor="note">Note for the resident (optional)</label>
            <textarea id="note" rows="2" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}
