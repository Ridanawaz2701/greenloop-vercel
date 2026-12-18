import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SlotForm from '../components/SlotForm.jsx';
import StateBox, { RetryButton } from '../components/StateBox.jsx';

export default function CoordinatorSlotsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dlgError, setDlgError] = useState('');

  const meta = useAsync((s) => endpoints.meta(s), []);
  const slots = useAsync((s) => endpoints.slots({}, s), []);

  const list = slots.data?.slots ?? [];
  const editing = list.find((s) => s.id === params.get('edit'));
  const closeForm = () => { setAdding(false); setParams({}); };

  function saved(slot, created) {
    toast.show(created ? 'Slot added.' : 'Slot updated.');
    closeForm(); slots.reload(); meta.reload();
  }

  async function confirmDelete() {
    setBusy(true); setDlgError('');
    try {
      await endpoints.deleteSlot(del.id);
      toast.show('Slot deleted.');
      setDel(null); slots.reload(); meta.reload();
    } catch (err) { setDlgError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="page-head">
        <h1>Manage slots</h1>
        {!adding && !editing && <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add slot</button>}
      </div>

      {(adding || editing) && <SlotForm key={editing?.id ?? 'new'} slot={editing} meta={meta.data} onSaved={saved} onCancel={closeForm} />}

      {slots.error && !slots.data ? (
        <StateBox kind="error" title="We could not load the slots" message={slots.error.message} action={<RetryButton onClick={slots.reload} />} />
      ) : slots.loading && !slots.data ? (
        <StateBox kind="loading" title="Loading slots…" />
      ) : list.length === 0 ? (
        <StateBox kind="empty" title="There are no slots yet" message="Add the first weekly pickup slot." />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th>Zone</th><th>When</th><th>Places</th><th>Max kg</th><th>Materials</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td data-label="Zone"><div><b>{s.zone}</b></div></td>
                  <td data-label="When"><div>{s.day}<br /><span className="muted small">{s.timeRange}</span></div></td>
                  <td data-label="Places"><div>{s.booked}/{s.capacity}<br /><span className={`small ${s.spaceLeft === 0 ? 'text-red' : 'muted'}`}>{s.spaceLeft === 0 ? 'full' : `${s.spaceLeft} left`}</span></div></td>
                  <td data-label="Max kg"><div>{s.maxKg}</div></td>
                  <td data-label="Materials"><div><span className="small">{s.materials.map((m) => meta.data?.materials[m]?.label ?? m).join(', ')}</span></div></td>
                  <td className="actions">
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => { setAdding(false); setParams({ edit: s.id }); }}>Edit</button>
                    <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => { setDlgError(''); setDel(s); }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {del && (
        <ConfirmDialog title="Delete this slot?" message={`${del.zone}, ${del.day} ${del.timeRange}. This cannot be undone. Slots that have requests cannot be deleted.`}
          confirmLabel="Delete slot" danger busy={busy} error={dlgError} onConfirm={confirmDelete} onCancel={() => setDel(null)} />
      )}
    </>
  );
}
