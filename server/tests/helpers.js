import assert from 'node:assert/strict';
import request from 'supertest';
import { config } from '../src/config.js';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { seedDatabase } from '../src/seed/data.js';
import { Slot } from '../src/models/Slot.js';

export async function setup(appOptions) {
  assert.equal(config.env, 'test', 'Tests must run with NODE_ENV=test (use npm test).');
  await connectDb();
  await seedDatabase({ withRequests: false });   // materials, 8 slots, demo accounts; no requests
  return createApp(appOptions);
}
export const teardown = () => disconnectDb();

/** A supertest agent that keeps cookies, logged in as a seeded demo account. */
export async function loginAs(app, email, password = config.seedPassword) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200, `login as ${email} failed: ${res.text}`);
  return agent;
}
export const asCoordinator = (app) => loginAs(app, 'coordinator@greenloop.test');
export const asAyesha = (app) => loginAs(app, 'ayesha@greenloop.test');
export const asBilal = (app) => loginAs(app, 'bilal@greenloop.test');

export async function slotId(zone, day) {
  const s = await Slot.findOne({ zone, day });
  assert.ok(s, `seed slot ${zone} ${day} missing`);
  return String(s._id);
}

/** A valid request body; override single fields per test. */
export const body = (slot, over = {}) => ({
  name: 'Ayesha Khan', phone: '0300-1234567', address: 'House 14, Street 6, Saddar',
  slotId: slot, materials: ['paper'], weight: 10, notes: '', ...over,
});

export async function spaceLeft(app, id) {
  const r = await request(app).get(`/api/slots/${id}`);
  return r.body.slot.spaceLeft;
}
