/** Same credit rule as Assignments 1 and 2 (and the server): weight is split evenly across the chosen materials. */
export function calcCredit(codes, weight, materials = {}) {
  const w = Number(weight);
  if (!codes.length || !(w > 0)) return 0;
  const share = w / codes.length;
  return Math.round(codes.reduce((sum, c) => sum + (materials[c]?.rate ?? 0) * share, 0));
}

export const rs = (n) => `Rs ${Number(n || 0).toLocaleString('en-PK')}`;
export const kg = (n) => `${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 1 })} kg`;

export const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', collected: 'Collected', rejected: 'Rejected' };
export const STATUS_HELP = {
  pending: 'Waiting for a coordinator to confirm',
  confirmed: 'Confirmed: have your materials ready',
  collected: 'Picked up. Thank you!',
  rejected: 'Not accepted',
};

export function shortDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export const slotLabel = (s) => `${s.day} ${s.timeRange}`;

/** 03001234567 -> 0300-1234567 (the server stores digits only). */
export const fmtPhone = (p = '') => (/^\d{11}$/.test(p) ? `${p.slice(0, 4)}-${p.slice(4)}` : p);
