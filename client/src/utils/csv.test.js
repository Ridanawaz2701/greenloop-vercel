import { describe, expect, it, vi } from 'vitest';
import { buildCsv, csvCell, fetchAllRequests } from './csv.js';

const request = {
  id: 'r1', name: 'Ayesha Khan', user: { email: 'ayesha@greenloop.test' }, phone: '03001234567', address: 'House 14, Street 6, Saddar',
  zone: 'Saddar', day: 'Tuesday', timeRange: '10:00–12:00', materials: ['paper', 'metal'], weight: 18, credit: 1440,
  status: 'confirmed', createdAt: '2026-12-20T10:00:00Z',
};

describe('csvCell', () => {
  it('quotes commas, quotes and new lines, and leaves plain text alone', () => {
    expect(csvCell('Saddar')).toBe('Saddar');
    expect(csvCell('House 14, Street 6')).toBe('"House 14, Street 6"');
    expect(csvCell('the "blue" gate')).toBe('"the ""blue"" gate"');
    expect(csvCell('a\nb')).toBe('"a\nb"');
    expect(csvCell(undefined)).toBe('');
  });
  it('makes text that looks like a formula harmless, but keeps numbers as numbers', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvCell(12.5)).toBe('12.5');
  });
});

describe('buildCsv', () => {
  it('writes a header and one line per request', () => {
    const [header, row, end] = buildCsv([request], { paper: { label: 'Paper & newspaper' } }).split('\r\n');
    expect(header).toBe('\uFEFFResident,Email,Phone,Address,Zone,Day,Time,Materials,Weight (kg),Credit (Rs),Status,Requested on');
    expect(row).toBe('Ayesha Khan,ayesha@greenloop.test,0300-1234567,"House 14, Street 6, Saddar",Saddar,Tuesday,10:00–12:00,Paper & newspaper; metal,18,1440,Confirmed,2026-12-20');
    expect(end).toBe('');
  });
});

describe('fetchAllRequests', () => {
  it('reads every page with the same filters and drops repeated rows', async () => {
    const pages = { 1: [{ id: 'a' }, { id: 'b' }], 2: [{ id: 'b' }, { id: 'c' }] };
    const getPage = vi.fn(async ({ page }) => ({ requests: pages[page], pages: 2 }));
    const rows = await fetchAllRequests(getPage, { status: 'pending', zone: 'Saddar', q: '' });
    expect(rows.map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(getPage).toHaveBeenCalledTimes(2);
    expect(getPage).toHaveBeenLastCalledWith({ status: 'pending', zone: 'Saddar', q: '', page: 2, limit: 50 });
  });
});
