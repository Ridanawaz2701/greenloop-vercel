import mongoose from 'mongoose';
import { PickupRequest } from '../models/PickupRequest.js';
import { Slot } from '../models/Slot.js';
import { getMaterialMap } from './materials.js';

const r1 = (n) => Math.round((n || 0) * 10) / 10;

/** kg split evenly across the chosen materials, so each request is counted once overall. */
const materialPipeline = (match) => [
  { $match: match },
  { $addFields: { share: { $divide: ['$weight', { $size: '$materials' }] } } },
  { $unwind: '$materials' },
  { $group: { _id: '$materials', kg: { $sum: '$share' }, requests: { $sum: 1 } } },
  { $sort: { kg: -1 } },
];

async function withLabels(rows) {
  const map = await getMaterialMap();
  return rows.map((m) => ({ code: m._id, label: map[m._id]?.label ?? m._id, kg: r1(m.kg), requests: m.requests }));
}

const statusRows = (rows) => {
  const out = { pending: 0, confirmed: 0, collected: 0, rejected: 0 };
  const kg = { pending: 0, confirmed: 0, collected: 0, rejected: 0 };
  const credit = { pending: 0, confirmed: 0, collected: 0, rejected: 0 };
  for (const s of rows) { out[s._id] = s.count; kg[s._id] = r1(s.kg); credit[s._id] = s.credit; }
  return { counts: out, kg, credit };
};

/** Zone board: places per zone. Used by the public home page and the coordinator dashboard. */
async function zoneBoard() {
  return Slot.aggregate([
    { $group: { _id: '$zone', slots: { $sum: 1 }, capacity: { $sum: '$capacity' }, booked: { $sum: '$booked' } } },
    { $project: { _id: 0, zone: '$_id', slots: 1, capacity: 1, booked: 1, spaceLeft: { $max: [0, { $subtract: ['$capacity', '$booked'] }] } } },
    { $sort: { zone: 1 } },
  ]);
}

/** Public: no login needed, no personal data. */
export async function publicStats() {
  const [done] = await PickupRequest.aggregate([
    { $match: { status: 'collected' } },
    { $group: { _id: null, pickups: { $sum: 1 }, kg: { $sum: '$weight' }, credit: { $sum: '$credit' } } },
  ]);
  const zones = await zoneBoard();
  return {
    pickupsCollected: done?.pickups ?? 0,
    kgCollected: r1(done?.kg),
    creditIssued: done?.credit ?? 0,
    openPlaces: zones.reduce((n, z) => n + z.spaceLeft, 0),
    zones,
  };
}

/** Resident: my own impact. */
export async function myStats(userId) {
  const uid = new mongoose.Types.ObjectId(String(userId));
  const [byStatus, byMaterial] = await Promise.all([
    PickupRequest.aggregate([{ $match: { user: uid } }, { $group: { _id: '$status', count: { $sum: 1 }, kg: { $sum: '$weight' }, credit: { $sum: '$credit' } } }]),
    PickupRequest.aggregate(materialPipeline({ user: uid, status: 'collected' })),
  ]);
  const s = statusRows(byStatus);
  return {
    counts: s.counts,
    totalRequests: Object.values(s.counts).reduce((a, b) => a + b, 0),
    kgRecycled: s.kg.collected,
    creditEarned: s.credit.collected,
    creditPending: s.credit.pending + s.credit.confirmed,
    byMaterial: await withLabels(byMaterial),
  };
}

/** Coordinator: the whole system. */
export async function summaryStats() {
  const [byStatus, byZone, byMaterial, zones] = await Promise.all([
    PickupRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, kg: { $sum: '$weight' }, credit: { $sum: '$credit' } } }]),
    PickupRequest.aggregate([
      { $match: { status: { $ne: 'rejected' } } },
      { $group: { _id: '$zone', requests: { $sum: 1 }, kg: { $sum: '$weight' } } },
      { $sort: { requests: -1, _id: 1 } },
    ]),
    PickupRequest.aggregate(materialPipeline({ status: { $ne: 'rejected' } })),
    zoneBoard(),
  ]);
  const s = statusRows(byStatus);
  return {
    counts: s.counts,
    totalRequests: Object.values(s.counts).reduce((a, b) => a + b, 0),
    needsReview: s.counts.pending,
    kgCollected: s.kg.collected,
    creditIssued: s.credit.collected,
    byZone: byZone.map((z) => ({ zone: z._id, requests: z.requests, kg: r1(z.kg) })),
    byMaterial: await withLabels(byMaterial),
    zones,
  };
}
