import { useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import RequestItem from '../components/RequestItem.jsx';
import StatCard from '../components/StatCard.jsx';
import StateBox, { RetryButton } from '../components/StateBox.jsx';
import { STATUS_LABEL, kg, rs } from '../utils/format.js';

const TABS = ['', 'pending', 'confirmed', 'collected', 'rejected'];

export default function MyRequestsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dlgError, setDlgError] = useState('');

  const meta = useAsync((s) => endpoints.meta(s), []);
  const stats = useAsync((s) => endpoints.myStats(s), []);
  const list = useAsync((s) => endpoints.requests({ status, limit: 50 }, s), [status]);

  async function confirmCancel() {
    setBusy(true); setDlgError('');
    try {
      await endpoints.deleteRequest(target.id);
      toast.show('Request cancelled. The place was returned to the slot.');
      setTarget(null); list.reload(); stats.reload();
    } catch (err) { setDlgError(err.message); }
    finally { setBusy(false); }
  }

  const st = stats.data?.stats;
  const rows = list.data?.requests ?? [];

  return (
    <>
      <div className="page-head">
        <h1>My requests</h1>
        <Link className="btn btn-primary" to="/request">New request</Link>
      </div>

      {st && (
        <section className="stats" aria-label="My recycling summary">
          <StatCard label="Pickups collected" value={st.counts.collected} />
          <StatCard label="Recycled" value={kg(st.kgRecycled)} />
          <StatCard label="Credit earned" value={rs(st.creditEarned)} tone="green" />
          <StatCard label="Credit pending" value={rs(st.creditPending)} note="from open requests" />
        </section>
      )}

      <div className="tabs" role="tablist" aria-label="Filter by status">
        {TABS.map((t) => (
          <button key={t || 'all'} type="button" role="tab" aria-selected={status === t} className={status === t ? 'active' : ''} onClick={() => setStatus(t)}>
            {t ? STATUS_LABEL[t] : 'All'}{st ? <span className="count">{t ? st.counts[t] : st.totalRequests}</span> : null}
          </button>
        ))}
      </div>

      {list.error && !list.data ? (
        <StateBox kind="error" title="We could not load your requests" message={list.error.message} action={<RetryButton onClick={list.reload} />} />
      ) : list.loading && !list.data ? (
        <StateBox kind="loading" title="Loading your requests…" />
      ) : rows.length === 0 ? (
        status ? (
          <StateBox kind="empty" title={`No ${STATUS_LABEL[status].toLowerCase()} requests`} message="Pick another tab to see your other requests." />
        ) : (
          <StateBox kind="empty" title="You have no pickup requests yet" message="Choose a slot in your zone and your first pickup is a minute away."
            action={<Link className="btn btn-primary" to="/">Browse pickup slots</Link>} />
        )
      ) : (
        <div className={`grid-cards ${list.loading ? 'is-refreshing' : ''}`}>
          {rows.map((r) => <RequestItem key={r.id} request={r} materials={meta.data?.materials} onCancel={(x) => { setDlgError(''); setTarget(x); }} />)}
        </div>
      )}

      {target && (
        <ConfirmDialog title={target.status === 'rejected' ? 'Remove this request?' : 'Cancel this pickup request?'}
          message={`${target.zone}, ${target.day} ${target.timeRange}. ${target.status === 'rejected' ? '' : 'Your place in the slot will be released for someone else.'}`}
          confirmLabel={target.status === 'rejected' ? 'Remove' : 'Cancel request'} danger busy={busy} error={dlgError}
          onConfirm={confirmCancel} onCancel={() => setTarget(null)} />
      )}
    </>
  );
}
