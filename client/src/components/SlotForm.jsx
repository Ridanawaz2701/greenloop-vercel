import { useState } from 'react';
import Alert from './Alert.jsx';
import Field, { aria } from './Field.jsx';
import MaterialChecklist from './MaterialChecklist.jsx';
import { endpoints } from '../api/client.js';

const EMPTY = { zone: '', day: 'Monday', timeRange: '', capacity: '', maxKg: '', materials: [] };

/** Coordinator form to add or edit a slot. The server does the real validation; its messages are shown per field. */
export default function SlotForm({ slot, meta, onSaved, onCancel }) {
  const [form, setForm] = useState(slot ? { zone: slot.zone, day: slot.day, timeRange: slot.timeRange, capacity: slot.capacity, maxKg: slot.maxKg, materials: slot.materials } : EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError('');
    try {
      const r = slot ? await endpoints.updateSlot(slot.id, form) : await endpoints.createSlot(form);
      onSaved(r.slot, !slot);
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.status === 422 ? 'Please fix the highlighted problems.' : err.message);
    } finally { setBusy(false); }
  }

  return (
    <form className="card slot-form" onSubmit={submit} noValidate aria-label={slot ? 'Edit slot' : 'Add slot'}>
      <h3>{slot ? `Edit slot: ${slot.zone}, ${slot.day}` : 'Add a pickup slot'}</h3>
      <Alert title={formError} />
      <div className="grid-2">
        <Field id="s-zone" label="Zone" error={errors.zone}>
          <input {...aria('s-zone', errors.zone)} value={form.zone} onChange={set('zone')} maxLength={60} />
        </Field>
        <Field id="s-day" label="Day" error={errors.day}>
          <select {...aria('s-day', errors.day)} value={form.day} onChange={set('day')}>
            {(meta?.days ?? []).map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field id="s-time" label="Time range" hint="Like 09:00–11:00" error={errors.timeRange}>
          <input {...aria('s-time', errors.timeRange, true)} value={form.timeRange} onChange={set('timeRange')} placeholder="09:00–11:00" />
        </Field>
        <Field id="s-cap" label="Places (capacity)" error={errors.capacity}>
          <input {...aria('s-cap', errors.capacity)} type="number" min="1" max="100" inputMode="numeric" value={form.capacity} onChange={set('capacity')} />
        </Field>
        <Field id="s-kg" label="Max kg per request" error={errors.maxKg}>
          <input {...aria('s-kg', errors.maxKg)} type="number" min="1" max="200" inputMode="numeric" value={form.maxKg} onChange={set('maxKg')} />
        </Field>
      </div>
      <MaterialChecklist legend="Accepted materials" idPrefix="s-mat" materials={meta?.materials} value={form.materials}
        onChange={(m) => setForm((f) => ({ ...f, materials: m }))} error={errors.materials} />
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : slot ? 'Save changes' : 'Add slot'}</button>
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
