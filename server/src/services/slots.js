import mongoose from 'mongoose';
import { Slot } from '../models/Slot.js';
import { Material } from '../models/Material.js';
import { PickupRequest, ACTIVE_STATUSES } from '../models/PickupRequest.js';
import { badRequest, conflict, invalid, notFound, parse } from '../errors.js';
import { slotSchema } from '../validators/schemas.js';
import { getMaterialMap } from './materials.js';

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function assertObjectId(id, what = 'id') {
  if (!mongoose.isValidObjectId(id) || String(id).length !== 24) throw badRequest(`That ${what} is not valid.`);
}

export async function listSlots(f = {}) {
  const filter = {};
  if (f.zone) filter.zone = f.zone;
  if (f.day) filter.day = f.day;
  if (f.material) filter.materials = f.material;
  if (f.available === '1' || f.available === 'true') filter.$expr = { $lt: ['$booked', '$capacity'] };
  if (f.q) {
    const rx = new RegExp(escapeRegex(f.q), 'i');
    const codes = (await Material.find({ label: rx }).select('code').lean()).map((m) => m.code);
    filter.$or = [{ zone: rx }, { day: rx }, { timeRange: rx }, ...(codes.length ? [{ materials: { $in: codes } }] : [])];
  }
  const slots = await Slot.find(filter).sort({ _id: 1 });
  const total = await Slot.countDocuments();
  return { slots: slots.map((s) => s.toJSON()), total };
}

export async function getSlot(id) {
  assertObjectId(id, 'slot id');
  const s = await Slot.findById(id);
  if (!s) throw notFound('Slot not found.');
  return s;
}

async function assertKnownMaterials(codes) {
  const map = await getMaterialMap();
  if (codes.some((c) => !map[c])) throw invalid({ materials: 'One or more materials are not recognised.' });
}

export async function createSlot(input) {
  const c = parse(slotSchema, input);
  await assertKnownMaterials(c.materials);
  try {
    return (await Slot.create({ ...c, booked: 0 })).toJSON();
  } catch (e) {
    if (e.code === 11000) throw conflict('A slot for that zone, day and time already exists.');
    throw e;
  }
}

export async function updateSlot(id, input) {
  const slot = await getSlot(id);
  const c = parse(slotSchema, input);
  await assertKnownMaterials(c.materials);

  const errors = {};
  const active = await PickupRequest.find({ slot: slot._id, active: true }).select('weight materials').lean();
  const identityChanged = c.zone !== slot.zone || c.day !== slot.day || c.timeRange !== slot.timeRange;
  if (identityChanged && active.length) {
    throw conflict('This slot has active requests, so its zone, day and time cannot change. Reject or complete them first.');
  }
  if (c.capacity < slot.booked) errors.capacity = `Capacity cannot be lower than the ${slot.booked} places already taken.`;
  const heaviest = active.reduce((m, r) => Math.max(m, r.weight), 0);
  if (c.maxKg < heaviest) errors.maxKg = `An active request is ${heaviest} kg, so the limit cannot be below that.`;
  const stillUsed = [...new Set(active.flatMap((r) => r.materials))].filter((m) => !c.materials.includes(m));
  if (stillUsed.length) errors.materials = `Active requests still use: ${stillUsed.join(', ')}.`;
  if (Object.keys(errors).length) throw invalid(errors);

  try {
    // The filter re-checks capacity at write time so a booking made a moment ago cannot be overwritten.
    const updated = await Slot.findOneAndUpdate({ _id: slot._id, booked: { $lte: c.capacity } }, { $set: c }, { new: true, runValidators: true });
    if (!updated) throw invalid({ capacity: 'Places were booked while you were editing. Reload and try again.' });
    return updated.toJSON();
  } catch (e) {
    if (e.code === 11000) throw conflict('A slot for that zone, day and time already exists.');
    throw e;
  }
}

export async function deleteSlot(id) {
  const slot = await getSlot(id);
  if (await PickupRequest.exists({ slot: slot._id })) {
    throw conflict('This slot has pickup requests (active or in history), so it cannot be deleted. Edit it instead.');
  }
  await Slot.deleteOne({ _id: slot._id });
}

/** Atomically takes one place; null means the slot is full (or gone). Two people can never both take the last place. */
export function reservePlace(slotId) {
  return Slot.findOneAndUpdate({ _id: slotId, $expr: { $lt: ['$booked', '$capacity'] } }, { $inc: { booked: 1 } }, { new: true });
}
export function releasePlace(slotId) {
  return Slot.updateOne({ _id: slotId, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
}

export { ACTIVE_STATUSES };
