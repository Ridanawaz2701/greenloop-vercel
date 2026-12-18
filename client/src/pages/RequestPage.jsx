import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Alert from '../components/Alert.jsx';
import Field, { aria } from '../components/Field.jsx';
import MaterialChecklist from '../components/MaterialChecklist.jsx';
import StateBox, { RetryButton } from '../components/StateBox.jsx';
import { calcCredit, rs } from '../utils/format.js';

const PHONE = /^03\d{2}-?\d{7}$/;

/** Quick checks for instant feedback. The server repeats every one of them and stays the authority. */
function validate(f, slot) {
  const e = {};
  if (f.name.trim().length < 3 || f.name.trim().length > 60) e.name = 'Enter your full name (3 to 60 characters).';
  if (!PHONE.test(f.phone.trim())) e.phone = 'Enter a valid mobile number like 0300-1234567.';
  if (f.address.trim().length < 8 || f.address.trim().length > 120) e.address = 'Enter a pickup address (8 to 120 characters).';
  if (!f.slotId) e.slotId = 'Choose a pickup slot.';
  if (f.materials.length === 0) e.materials = 'Select at least one material.';
  const w = Number(f.weight);
  if (f.weight === '' || !Number.isFinite(w) || w < 1 || w > 200) e.weight = 'Estimated weight must be a number between 1 and 200 kg.';
  else if (slot && w > slot.maxKg) e.weight = `Load of ${w} kg is over this slot's limit of ${slot.maxKg} kg per request.`;
  if (f.notes.length > 200) e.notes = 'Notes must be text of at most 200 characters.';
  return e;
}

export default function RequestPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const meta = useAsync((s) => endpoints.meta(s), []);
  const slotsRes = useAsync((s) => endpoints.slots({}, s), []);
  const existing = useAsync((s) => (editing ? endpoints.request(id, s) : Promise.resolve(null)), [id]);

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const slots = slotsRes.data?.slots ?? [];
  const request = existing.data?.request;
  const ready = meta.data && slotsRes.data && (!editing || request);

  useEffect(() => {   // fill the form once everything it depends on has loaded
    if (form || !ready) return;
    if (editing) {
      const s = slots.find((x) => x.id === request.slotId);
      setForm({ name: request.name, phone: request.phone, address: request.address, zone: s?.zone ?? request.zone, slotId: request.slotId, materials: request.materials, weight: String(request.weight), notes: request.notes });
    } else {
      const pre = slots.find((x) => x.id === params.get('slot'));
      setForm({ name: user?.name ?? '', phone: '', address: '', zone: pre?.zone ?? '', slotId: pre?.id ?? '', materials: [], weight: '', notes: '' });
    }
  }, [ready, form, editing, request, slots, params, user]);

  const slot = slots.find((s) => s.id === form?.slotId);
  const zoneSlots = useMemo(() => slots.filter((s) => s.zone === form?.zone), [slots, form?.zone]);
  const zones = meta.data?.zones ?? [];
  const credit = form ? calcCredit(form.materials, form.weight, meta.data?.materials) : 0;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const chooseZone = (e) => setForm((f) => ({ ...f, zone: e.target.value, slotId: '', materials: [] }));
  const chooseSlot = (e) => {
    const next = slots.find((s) => s.id === e.target.value);
    setForm((f) => ({ ...f, slotId: e.target.value, materials: next ? f.materials.filter((m) => next.materials.includes(m)) : f.materials }));
  };

  async function submit(e) {
    e.preventDefault();
    setFormError('');
    const local = validate(form, slot);
    if (Object.keys(local).length) {
      setErrors(local);
      setFormError('Please fix the highlighted problems.');
      setTimeout(() => document.querySelector('[aria-invalid="true"], .checks.has-error input')?.focus(), 0);
      return;
    }
    setBusy(true); setErrors({});
    try {
      const payload = { name: form.name, phone: form.phone, address: form.address, slotId: form.slotId, materials: form.materials, weight: Number(form.weight), notes: form.notes };
      if (editing) await endpoints.updateRequest(id, payload); else await endpoints.createRequest(payload);
      toast.show(editing ? 'Request updated.' : 'Pickup requested! A coordinator will confirm it soon.');
      navigate('/my-requests');
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.status === 422 ? 'Please fix the highlighted problems.' : err.message);
      if (err.status === 422) slotsRes.reload();   // a slot may have just filled up
    } finally { setBusy(false); }
  }

  const loadError = meta.error || slotsRes.error || existing.error;
  if (loadError) {
    const forbidden = existing.error?.status === 403 || existing.error?.status === 404;
    return <StateBox kind="error" title={forbidden ? 'This request is not available' : 'We could not load the form'} message={loadError.message}
      action={forbidden ? <Link className="btn btn-primary" to="/my-requests">Back to my requests</Link> : <RetryButton onClick={() => { meta.reload(); slotsRes.reload(); existing.reload(); }} />} />;
  }
  if (!ready || !form) return <StateBox kind="loading" title="Loading the request form…" />;
  if (editing && request.status !== 'pending') {
    return <StateBox kind="empty" title="This request can no longer be edited" message={`It is ${request.status}. Only pending requests can be changed.`}
      action={<Link className="btn btn-primary" to="/my-requests">Back to my requests</Link>} />;
  }

  return (
    <>
      <h1>{editing ? 'Edit pickup request' : 'Request a pickup'}</h1>
      <div className="request-layout">
        <form className="card form" onSubmit={submit} noValidate aria-label="Pickup request">
          <Alert title={formError} />
          <div className="grid-2">
            <Field id="name" label="Full name" error={errors.name}>
              <input {...aria('name', errors.name)} autoComplete="name" value={form.name} onChange={set('name')} maxLength={60} />
            </Field>
            <Field id="phone" label="Mobile number" hint="Like 0300-1234567" error={errors.phone}>
              <input {...aria('phone', errors.phone, true)} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
          <Field id="address" label="Pickup address" error={errors.address}>
            <input {...aria('address', errors.address)} autoComplete="street-address" value={form.address} onChange={set('address')} maxLength={120} />
          </Field>
          <div className="grid-2">
            <Field id="zone" label="Zone">
              <select id="zone" value={form.zone} onChange={chooseZone}>
                <option value="">Choose a zone</option>
                {zones.map((z) => <option key={z}>{z}</option>)}
              </select>
            </Field>
            <Field id="slotId" label="Pickup slot" error={errors.slotId}>
              <select {...aria('slotId', errors.slotId)} value={form.slotId} onChange={chooseSlot} disabled={!form.zone}>
                <option value="">{form.zone ? 'Choose a slot' : 'Choose a zone first'}</option>
                {zoneSlots.map((s) => {
                  const own = editing && s.id === request.slotId;
                  const full = s.spaceLeft === 0 && !own;
                  return <option key={s.id} value={s.id} disabled={full}>{s.day} {s.timeRange} · {full ? 'full' : `${s.spaceLeft} left`}</option>;
                })}
              </select>
            </Field>
          </div>
          <MaterialChecklist legend="Materials" materials={meta.data.materials} value={form.materials}
            accepted={slot?.materials} onChange={(m) => setForm((f) => ({ ...f, materials: m }))} error={errors.materials} />
          <div className="grid-2">
            <Field id="weight" label="Estimated weight (kg)" hint={slot ? `Up to ${slot.maxKg} kg for this slot` : 'Between 1 and 200 kg'} error={errors.weight}>
              <input {...aria('weight', errors.weight, true)} type="number" inputMode="decimal" min="1" max="200" step="0.5" value={form.weight} onChange={set('weight')} />
            </Field>
            <Field id="notes" label="Notes for the collector (optional)" error={errors.notes}>
              <input {...aria('notes', errors.notes)} value={form.notes} onChange={set('notes')} maxLength={200} placeholder="e.g. Gate 2, ring the bell" />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit request'}</button>
            <Link to="/my-requests" className="btn btn-outline">Cancel</Link>
          </div>
        </form>

        <aside className="card summary" aria-label="Request summary" aria-live="polite">
          <h2>Your pickup</h2>
          {slot ? (
            <>
              <p className="summary-slot"><b>{slot.zone}</b><br />{slot.day}, {slot.timeRange}</p>
              <p className="muted">{slot.spaceLeft} of {slot.capacity} places left · max {slot.maxKg} kg</p>
            </>
          ) : <p className="muted">Choose a zone and slot to see the details.</p>}
          <p className="credit-label">Estimated credit</p>
          <p className="credit">{rs(credit)}</p>
          <p className="muted small">Weight is shared evenly across the materials you tick, then multiplied by each rate per kg.</p>
        </aside>
      </div>
    </>
  );
}
