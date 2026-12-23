/**
 * Add to calendar: turns a confirmed pickup into an .ics file (RFC 5545),
 * the standard format opened by Google Calendar, Outlook and Apple Calendar.
 */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;   // slots are in Pakistan time: UTC+5, no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;

/** Slots repeat weekly, so find the next one that has not started yet. Returns null for an unreadable day or time. */
export function nextPickup(day, timeRange, now = new Date()) {
  const target = DAYS.indexOf(day);
  const t = /^(\d{2}):(\d{2})\s?[–-]\s?(\d{2}):(\d{2})$/.exec(timeRange ?? '');
  if (target < 0 || !t) return null;
  const [h1, m1, h2, m2] = t.slice(1).map(Number);

  const local = new Date(now.getTime() + PKT_OFFSET_MS);   // read with getUTC*: the clock in Pakistan
  const daysAhead = (target - local.getUTCDay() + 7) % 7;
  const at = (h, m) => Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + daysAhead, h, m) - PKT_OFFSET_MS;

  let start = at(h1, m1);
  let end = at(h2, m2);
  if (start <= now.getTime()) { start += 7 * DAY_MS; end += 7 * DAY_MS; }   // today's slot already started: next week
  return { start: new Date(start), end: new Date(end) };
}

/** 2026-12-28T04:00:00.000Z -> 20261228T040000Z */
const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Commas, semicolons, backslashes and new lines have a meaning in .ics files, so user text is escaped. */
const escapeText = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/** The standard allows 75 bytes per line; longer lines continue on the next line after a space. */
function fold(line) {
  const encoder = new TextEncoder();
  let out = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > 73) { out += '\r\n '; bytes = 1; }
    out += ch;
    bytes += size;
  }
  return out;
}

/** Builds the .ics text for one request, or null when its day/time cannot be read. */
export function buildIcs(request, materials = {}, now = new Date()) {
  const when = nextPickup(request.day, request.timeRange, now);
  if (!when) return null;
  const items = request.materials.map((m) => materials[m]?.label ?? m).join(', ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GreenLoop//Recycling Pickup//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${request.id}@greenloop`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(when.start)}`,
    `DTEND:${stamp(when.end)}`,
    `SUMMARY:${escapeText(`GreenLoop recycling pickup (${request.zone})`)}`,
    `LOCATION:${escapeText(request.address)}`,
    `DESCRIPTION:${escapeText(`Have ready: ${items}\nEstimated weight: ${request.weight} kg`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Recycling pickup in 1 hour',
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}

/** Saves the text as a file from the browser; no server call is needed. */
export function downloadIcs(text, filename = 'greenloop-pickup.ics') {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
