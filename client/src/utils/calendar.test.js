import { describe, expect, it } from 'vitest';
import { buildIcs, nextPickup } from './calendar.js';

const wed = new Date('2026-12-23T07:00:00Z');   // Wednesday 12:00 in Pakistan
const request = {
  id: 'r1', zone: 'Saddar', day: 'Monday', timeRange: '09:00–11:00',
  address: 'House 14, Street 6; Saddar', materials: ['paper', 'metal'], weight: 12,
};

describe('nextPickup', () => {
  it('finds the next matching weekday and converts Pakistan time to UTC', () => {
    const { start, end } = nextPickup('Monday', '09:00–11:00', wed);
    expect(start.toISOString()).toBe('2026-12-28T04:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-28T06:00:00.000Z');
  });
  it('uses today when the slot is still ahead, and next week when it has started', () => {
    expect(nextPickup('Wednesday', '15:00-17:00', wed).start.toISOString()).toBe('2026-12-23T10:00:00.000Z');
    expect(nextPickup('Wednesday', '08:00 - 10:00', wed).start.toISOString()).toBe('2026-12-30T03:00:00.000Z');
  });
  it('uses the Pakistan weekday when it is still the previous day in UTC', () => {
    const thuInPakistan = new Date('2026-12-23T20:00:00Z');   // Thursday 01:00 in Pakistan
    expect(nextPickup('Thursday', '09:00–11:00', thuInPakistan).start.toISOString()).toBe('2026-12-24T04:00:00.000Z');
  });
  it('returns null for a day or time it cannot read', () => {
    expect(nextPickup('Someday', '09:00–11:00', wed)).toBeNull();
    expect(nextPickup('Monday', 'morning', wed)).toBeNull();
  });
});

describe('buildIcs', () => {
  const unfold = (s) => s.replace(/\r\n /g, '');

  it('creates an event with time, escaped address, materials and a reminder', () => {
    const ics = unfold(buildIcs(request, { paper: { label: 'Paper & newspaper' } }, wed));
    expect(ics).toContain('DTSTART:20261228T040000Z\r\n');
    expect(ics).toContain('LOCATION:House 14\\, Street 6\\; Saddar\r\n');
    expect(ics).toContain('Have ready: Paper & newspaper\\, metal\\nEstimated weight: 12 kg');
    expect(ics).toContain('TRIGGER:-PT1H');
  });
  it('keeps every line within the 75-byte limit, also for Urdu text', () => {
    const address = 'مکان نمبر ۱۴ گلی نمبر ۶ صدر راولپنڈی '.repeat(3);
    const ics = buildIcs({ ...request, address }, {}, wed);
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(unfold(ics)).toContain(address);
  });
  it('does not let typed text add its own calendar lines', () => {
    const ics = buildIcs({ ...request, address: 'House 1\r\nEND:VEVENT' }, {}, wed);
    expect(ics.match(/^END:VEVENT/gm)).toHaveLength(1);
  });
});
