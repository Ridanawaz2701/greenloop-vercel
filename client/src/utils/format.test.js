import { describe, expect, it } from 'vitest';
import { calcCredit, rs, kg, shortDate } from './format.js';

const materials = { paper: { label: 'Paper', rate: 40 }, cardboard: { label: 'Cardboard', rate: 30 }, metal: { label: 'Metal', rate: 120 } };

describe('calcCredit (same rule as the server)', () => {
  it('splits the weight evenly across materials', () => {
    expect(calcCredit(['paper', 'cardboard'], 20, materials)).toBe(700);   // 10x40 + 10x30
    expect(calcCredit(['paper', 'metal'], 20, materials)).toBe(1600);
  });
  it('is zero without materials or with a bad weight', () => {
    expect(calcCredit([], 10, materials)).toBe(0);
    expect(calcCredit(['paper'], '', materials)).toBe(0);
    expect(calcCredit(['paper'], -5, materials)).toBe(0);
    expect(calcCredit(['paper'], 'abc', materials)).toBe(0);
  });
  it('accepts a numeric string from a form field and ignores unknown materials', () => {
    expect(calcCredit(['paper'], '10', materials)).toBe(400);
    expect(calcCredit(['unknown'], 10, materials)).toBe(0);
  });
});

describe('formatters', () => {
  it('formats money, weight and dates', () => {
    expect(rs(1050)).toBe('Rs 1,050');
    expect(kg(12.5)).toBe('12.5 kg');
    expect(shortDate('2026-12-09T10:00:00Z')).toMatch(/9 Dec/);
    expect(shortDate(undefined)).toBe('');
  });
});

describe('fmtPhone', () => {
  it('shows stored digits with a dash', async () => {
    const { fmtPhone } = await import('./format.js');
    expect(fmtPhone('03001234567')).toBe('0300-1234567');
    expect(fmtPhone('')).toBe('');
  });
});
