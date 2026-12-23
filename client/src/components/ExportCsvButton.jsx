import { useState } from 'react';
import { endpoints } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { buildCsv, downloadCsv, fetchAllRequests } from '../utils/csv.js';

/** Coordinator only: downloads every request that matches the current filters, not just the visible page. */
export default function ExportCsvButton({ filters, materials, disabled }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const rows = await fetchAllRequests(endpoints.requests, filters);
      if (rows.length === 0) { toast.show('There are no requests to export.', 'error'); return; }
      downloadCsv(buildCsv(rows, materials), 'greenloop-requests.csv');
      toast.show(`Exported ${rows.length} request${rows.length === 1 ? '' : 's'}.`);
    } catch (err) {
      toast.show(err.message, 'error');
    } finally { setBusy(false); }
  }

  return <button type="button" className="btn btn-outline" disabled={disabled || busy} onClick={save}>{busy ? 'Exporting…' : 'Export CSV'}</button>;
}
