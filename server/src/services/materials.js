import { Material } from '../models/Material.js';

/** { code: { label, rate } } in display order. */
export async function getMaterialMap() {
  const rows = await Material.find().sort({ sortOrder: 1, _id: 1 }).lean();
  const map = {};
  for (const m of rows) map[m.code] = { label: m.label, rate: m.ratePerKg };
  return map;
}

/** Estimated credit: weight split evenly across the chosen materials, times each rate per kg (same as Assignments 1 and 2). */
export function calcCredit(codes, weight, map) {
  if (!codes.length || !(weight > 0)) return 0;
  const share = weight / codes.length;
  return Math.round(codes.reduce((sum, c) => sum + (map[c]?.rate ?? 0) * share, 0));
}
