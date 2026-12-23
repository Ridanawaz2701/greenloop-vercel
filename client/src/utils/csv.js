import { STATUS_LABEL, fmtPhone } from './format.js';

const PAGE_SIZE = 50;   // the largest page the API allows

const COLUMNS = [
  ['Resident', (r) => r.name],
  ['Email', (r) => r.user?.email],
  ['Phone', (r) => fmtPhone(r.phone)],   // the dash stops Excel from dropping the first 0
  ['Address', (r) => r.address],
  ['Zone', (r) => r.zone],
  ['Day', (r) => r.day],
  ['Time', (r) => r.timeRange],
  ['Materials', (r, materials) => r.materials.map((m) => materials[m]?.label ?? m).join('; ')],
  ['Weight (kg)', (r) => r.weight],
  ['Credit (Rs)', (r) => r.credit],
  ['Status', (r) => STATUS_LABEL[r.status] ?? r.status],
  ['Requested on', (r) => (r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : '')],
];

/**
 * One CSV cell. Text is quoted when it holds a comma, quote or new line. Text that starts like a formula
 * gets a leading apostrophe, so a resident cannot make Excel run something typed into the booking form.
 */
export function csvCell(value) {
  if (typeof value === 'number') return String(value);
  let text = String(value ?? '');
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Builds the whole file. The first character (BOM) tells Excel that the text is UTF-8. */
export function buildCsv(requests, materials = {}) {
  const lines = [COLUMNS.map(([title]) => csvCell(title)), ...requests.map((r) => COLUMNS.map(([, read]) => csvCell(read(r, materials))))];
  return '\uFEFF' + lines.map((cells) => cells.join(',')).join('\r\n') + '\r\n';
}

/** The API answers page by page, so ask for every page. `getPage` is endpoints.requests. */
export async function fetchAllRequests(getPage, filters) {
  const byId = new Map();   // by id: a booking made during the export cannot appear twice
  let pages = 1;
  for (let page = 1; page <= pages; page += 1) {
    const data = await getPage({ ...filters, page, limit: PAGE_SIZE });
    data.requests.forEach((r) => byId.set(r.id, r));
    pages = data.pages;
  }
  return [...byId.values()];
}

/** Saves the text as a file from the browser. */
export function downloadCsv(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
