import { PickupRequest, ACTIVE_STATUSES } from '../models/PickupRequest.js';
import { Slot } from '../models/Slot.js';
import { badRequest, conflict, forbidden, invalid, notFound, parse } from '../errors.js';
import { requestSchema, statusChangeSchema, requestQuerySchema } from '../validators/schemas.js';
import { calcCredit, getMaterialMap } from './materials.js';
import { assertObjectId, escapeRegex, releasePlace, reservePlace } from './slots.js';

export const MSG = {
  full: 'That slot is fully booked. Pick another slot.',
  duplicate: 'This phone number already has a request for this slot.',
  clash: (day) => `Time clash: this phone number already has a pickup booked on ${day}.`,
  noSlot: 'That pickup slot does not exist.',
};

/** Allowed status workflow (coordinator only). collected and rejected are final. */
export const TRANSITIONS = {
  pending: ['confirmed', 'rejected'],
  confirmed: ['collected', 'rejected'],
  collected: [],
  rejected: [],
};

const idOf = (v) => String(v?._id ?? v);
const isCoordinator = (u) => u.role === 'coordinator';

export function serializeRequest(r, { withUser = false } = {}) {
  const o = {
    id: idOf(r),
    status: r.status,
    name: r.name,
    phone: r.phone,
    address: r.address,
    weight: r.weight,
    credit: r.credit,
    notes: r.notes,
    materials: r.materials,
    slotId: idOf(r.slot),
    zone: r.zone,
    day: r.day,
    timeRange: r.timeRange,
    statusHistory: (r.statusHistory || []).map((h) => ({ status: h.status, at: h.at, note: h.note || '' })),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
  if (withUser && r.user && r.user.name) o.user = { id: idOf(r.user), name: r.user.name, email: r.user.email };
  return o;
}

async function loadRequest(id) {
  assertObjectId(id, 'request id');
  const r = await PickupRequest.findById(id);
  if (!r) throw notFound('Request not found.');
  return r;
}

/** Owner or coordinator may read; only the owner may edit. */
function assertOwner(user, r) {
  if (idOf(r.user) !== idOf(user._id)) throw forbidden('You can only change your own requests.');
}

export async function getRequest(user, id) {
  const r = await loadRequest(id);
  if (!isCoordinator(user)) assertOwner(user, r);
  if (isCoordinator(user)) await r.populate('user', 'name email');
  return serializeRequest(r, { withUser: isCoordinator(user) });
}

export async function listRequests(user, rawQuery) {
  const parsed = requestQuerySchema.safeParse(rawQuery);
  if (!parsed.success) throw badRequest('One of the filters is not valid.');
  const q = parsed.data;
  const filter = isCoordinator(user) ? {} : { user: user._id };   // residents only ever see their own
  if (q.status) filter.status = q.status;
  if (q.zone) filter.zone = q.zone;
  if (q.slot) filter.slot = q.slot;
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [{ name: rx }, { phone: rx }, { address: rx }, { zone: rx }];
  }
  const total = await PickupRequest.countDocuments(filter);
  let query = PickupRequest.find(filter).sort({ createdAt: -1, _id: -1 }).skip((q.page - 1) * q.limit).limit(q.limit);
  if (isCoordinator(user)) query = query.populate('user', 'name email');
  const rows = await query;
  return {
    requests: rows.map((r) => serializeRequest(r, { withUser: isCoordinator(user) })),
    total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total / q.limit)),
  };
}

/** Rules that need the database. Same rules as Assignments 1 and 2. */
async function checkRules(c, slot, map, { excludeId = null, currentSlotId = null } = {}) {
  const e = {};
  const unknown = c.materials.filter((m) => !map[m]);
  if (unknown.length) e.materials = 'One or more materials are not recognised.';
  else {
    const rejected = c.materials.filter((m) => !slot.materials.includes(m));
    if (rejected.length) e.materials = `This slot does not accept: ${rejected.map((m) => map[m].label).join(', ')}.`;
  }
  if (c.weight > slot.maxKg) e.weight = `Load of ${c.weight} kg is over this slot's limit of ${slot.maxKg} kg per request.`;

  const sameSlot = currentSlotId && idOf(currentSlotId) === idOf(slot);   // my own place stays valid when editing
  if (!sameSlot && slot.booked >= slot.capacity) e.slotId = MSG.full;

  const not = excludeId ? { _id: { $ne: excludeId } } : {};
  if (await PickupRequest.exists({ phone: c.phone, slot: slot._id, active: true, ...not })) e.slotId = MSG.duplicate;
  else if (await PickupRequest.exists({ phone: c.phone, day: slot.day, active: true, ...not })) e.slotId = MSG.clash(slot.day);
  return e;
}

function uniqueViolation(err) {
  if (err?.code !== 11000) return null;
  return err.keyPattern?.slot ? MSG.duplicate : MSG.clash('that day');
}

export async function createRequest(user, input) {
  const c = parse(requestSchema, input);
  const map = await getMaterialMap();
  const slot = await Slot.findById(c.slotId);
  if (!slot) throw invalid({ slotId: MSG.noSlot });
  const errors = await checkRules(c, slot, map);
  if (Object.keys(errors).length) throw invalid(errors);

  if (!(await reservePlace(slot._id))) throw invalid({ slotId: MSG.full });   // atomic: no overbooking under concurrency
  try {
    const doc = await PickupRequest.create({
      user: user._id, slot: slot._id, zone: slot.zone, day: slot.day, timeRange: slot.timeRange,
      name: c.name, phone: c.phone, address: c.address, materials: c.materials, weight: c.weight, notes: c.notes,
      credit: calcCredit(c.materials, c.weight, map),
      status: 'pending', active: true, statusHistory: [{ status: 'pending', by: user._id }],
    });
    return serializeRequest(doc);
  } catch (err) {
    await releasePlace(slot._id);   // undo the reservation if the insert failed
    const msg = uniqueViolation(err);
    if (msg) throw invalid({ slotId: msg });
    throw err;
  }
}

export async function updateRequest(user, id, input) {
  const r = await loadRequest(id);
  assertOwner(user, r);
  if (r.status !== 'pending') throw conflict(`Only pending requests can be edited. This one is ${r.status}.`);

  const c = parse(requestSchema, input);
  const map = await getMaterialMap();
  const slot = await Slot.findById(c.slotId);
  if (!slot) throw invalid({ slotId: MSG.noSlot });
  const errors = await checkRules(c, slot, map, { excludeId: r._id, currentSlotId: r.slot });
  if (Object.keys(errors).length) throw invalid(errors);

  const moved = idOf(slot) !== idOf(r.slot);
  if (moved && !(await reservePlace(slot._id))) throw invalid({ slotId: MSG.full });
  try {
    // Only a still-pending request of this owner can be written: a coordinator decision made a moment ago wins.
    const updated = await PickupRequest.findOneAndUpdate(
      { _id: r._id, user: user._id, status: 'pending' },
      { $set: {
          slot: slot._id, zone: slot.zone, day: slot.day, timeRange: slot.timeRange,
          name: c.name, phone: c.phone, address: c.address, materials: c.materials, weight: c.weight, notes: c.notes,
          credit: calcCredit(c.materials, c.weight, map),
      } },
      { new: true, runValidators: true }
    );
    if (!updated) {
      if (moved) await releasePlace(slot._id);
      throw conflict('This request was changed by a coordinator while you were editing it. Reload to see its new status.');
    }
    if (moved) await releasePlace(r.slot);
    return serializeRequest(updated);
  } catch (err) {
    if (moved && err?.code === 11000) await releasePlace(slot._id);
    const msg = uniqueViolation(err);
    if (msg) throw invalid({ slotId: msg });
    throw err;
  }
}

export async function changeStatus(user, id, input) {
  const { status: to, note } = parse(statusChangeSchema, input);
  const r = await loadRequest(id);
  if (!TRANSITIONS[r.status].includes(to)) {
    throw conflict(`A ${r.status} request cannot be marked ${to}.`, { code: 'bad_transition' });
  }
  const active = ACTIVE_STATUSES.includes(to);
  const updated = await PickupRequest.findOneAndUpdate(
    { _id: r._id, status: r.status },   // guards against two coordinators acting at once
    { $set: { status: to, active }, $push: { statusHistory: { status: to, by: user._id, note, at: new Date() } } },
    { new: true }
  );
  if (!updated) throw conflict('Someone else already changed this request. Reload to see its new status.');
  if (!active) await releasePlace(r.slot);   // collected / rejected frees the place for the next week
  await updated.populate('user', 'name email');
  return serializeRequest(updated, { withUser: true });
}

export async function deleteRequest(user, id) {
  const r = await loadRequest(id);
  if (!isCoordinator(user)) {
    assertOwner(user, r);
    if (r.status === 'collected') throw conflict('Completed pickups are kept as a record and cannot be removed.');
  }
  const removed = await PickupRequest.findOneAndDelete({ _id: r._id });
  if (removed?.active) await releasePlace(removed.slot);
}
