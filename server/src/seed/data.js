// Demo data: the 6 materials and 8 slots from Assignments 1 and 2, plus demo accounts and requests.
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { Material } from '../models/Material.js';
import { Slot } from '../models/Slot.js';
import { User } from '../models/User.js';
import { PickupRequest } from '../models/PickupRequest.js';
import { calcCredit } from '../services/materials.js';

export const MATERIALS = [
  ['paper', 'Paper & newspaper', 40], ['cardboard', 'Cardboard', 30], ['plastic', 'Plastic bottles', 60],
  ['glass', 'Glass', 10], ['metal', 'Metal & cans', 120], ['ewaste', 'Small e-waste', 150],
];

// zone, day, time, capacity, already booked by others (outside the app), max kg per request, accepted materials
export const SLOTS = [
  ['Satellite Town', 'Monday', '09:00–11:00', 8, 5, 40, ['paper', 'cardboard', 'plastic']],
  ['Satellite Town', 'Thursday', '15:00–17:00', 6, 6, 50, ['glass', 'metal', 'plastic']],
  ['Saddar', 'Tuesday', '10:00–12:00', 10, 4, 60, ['paper', 'cardboard', 'metal', 'ewaste']],
  ['Bahria Town Phase 4', 'Wednesday', '08:00–10:00', 12, 9, 45, ['plastic', 'glass', 'metal']],
  ['Chaklala Scheme III', 'Friday', '14:00–16:00', 5, 2, 30, ['paper', 'plastic', 'ewaste']],
  ['Westridge', 'Saturday', '09:30–11:30', 8, 7, 55, ['cardboard', 'paper', 'glass', 'metal']],
  ['Saddar', 'Saturday', '16:00–18:00', 6, 1, 35, ['plastic', 'glass', 'ewaste']],
  ['Bahria Town Phase 4', 'Monday', '17:00–19:00', 10, 3, 40, ['paper', 'cardboard']],
];

export const DEMO_USERS = [
  { key: 'coordinator', name: 'Hamza Raza', email: 'coordinator@greenloop.test', role: 'coordinator' },
  { key: 'ayesha', name: 'Ayesha Khan', email: 'ayesha@greenloop.test', role: 'resident' },
  { key: 'bilal', name: 'Bilal Ahmed', email: 'bilal@greenloop.test', role: 'resident' },
  { key: 'sana', name: 'Sana Malik', email: 'sana@greenloop.test', role: 'resident' },
];

// user key, slot index in SLOTS, phone, address, materials, kg, status, note
const REQUESTS = [
  ['ayesha', 2, '03001234567', 'House 14, Street 6, Saddar', ['paper', 'cardboard'], 18, 'collected', 'Collected, thank you!'],
  ['ayesha', 0, '03001234567', 'House 14, Street 6, Saddar', ['paper', 'plastic'], 12, 'confirmed', ''],
  ['ayesha', 4, '03001234567', 'House 14, Street 6, Saddar', ['ewaste'], 6, 'pending', ''],
  ['bilal', 3, '03217654321', 'Shop 7, Phase 4 Market, Bahria Town', ['plastic', 'glass', 'metal'], 30, 'pending', ''],
  ['bilal', 6, '03217654321', 'Shop 7, Phase 4 Market, Bahria Town', ['glass'], 25, 'rejected', 'Glass load too heavy for the van that day.'],
  ['sana', 2, '03335550142', 'Flat 3B, Askari Apartments, Saddar', ['metal', 'ewaste'], 20, 'collected', ''],
  ['sana', 7, '03335550142', 'Flat 3B, Askari Apartments, Saddar', ['cardboard'], 10, 'pending', ''],
  ['sana', 5, '03335550142', 'Flat 3B, Askari Apartments, Saddar', ['glass', 'metal'], 22, 'confirmed', ''],
];

export async function seedDatabase({ withRequests = true } = {}) {
  await Promise.all([Material.deleteMany({}), Slot.deleteMany({}), User.deleteMany({}), PickupRequest.deleteMany({})]);
  await Promise.all([Material.syncIndexes(), Slot.syncIndexes(), User.syncIndexes(), PickupRequest.syncIndexes()]);

  const materials = await Material.insertMany(MATERIALS.map(([code, label, ratePerKg], i) => ({ code, label, ratePerKg, sortOrder: i })));
  const map = Object.fromEntries(materials.map((m) => [m.code, { label: m.label, rate: m.ratePerKg }]));

  const slots = await Slot.insertMany(SLOTS.map(([zone, day, timeRange, capacity, booked, maxKg, mats]) => ({ zone, day, timeRange, capacity, booked, maxKg, materials: mats })));

  const passwordHash = await bcrypt.hash(config.seedPassword, config.bcryptRounds);
  const users = {};
  for (const u of DEMO_USERS) users[u.key] = await User.create({ name: u.name, email: u.email, role: u.role, passwordHash });

  if (withRequests) {
    for (const [who, slotIdx, phone, address, mats, weight, status, note] of REQUESTS) {
      const slot = slots[slotIdx];
      const active = status === 'pending' || status === 'confirmed';
      const day = 86400000;
      const history = [{ status: 'pending', by: users[who]._id, at: new Date(Date.now() - 6 * day) }];
      if (status !== 'pending') history.push({ status, by: users.coordinator._id, note, at: new Date(Date.now() - 3 * day) });
      await PickupRequest.create({
        user: users[who]._id, slot: slot._id, zone: slot.zone, day: slot.day, timeRange: slot.timeRange,
        name: users[who].name, phone, address, materials: mats, weight, credit: calcCredit(mats, weight, map),
        status, active, statusHistory: history,
      });
      if (active) await Slot.updateOne({ _id: slot._id }, { $inc: { booked: 1 } });   // active requests hold a place
    }
  }
  return { materials: materials.length, slots: slots.length, users: DEMO_USERS.length };
}
