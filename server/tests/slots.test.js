import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { PickupRequest } from '../src/models/PickupRequest.js';
import { setup, teardown, asAyesha, asCoordinator, slotId, body } from './helpers.js';

let app;
before(async () => { app = await setup(); });
after(teardown);

const newSlot = (over = {}) => ({ zone: 'Bhara Kahu', day: 'Friday', timeRange: '09:00–11:00', capacity: 5, maxKg: 40, materials: ['paper', 'glass'], ...over });

describe('reading slots (public)', () => {
  test('lists all 8 seeded slots with spaceLeft', async () => {
    const res = await request(app).get('/api/slots');
    assert.equal(res.status, 200);
    assert.equal(res.body.slots.length, 8);
    assert.equal(res.body.total, 8);
    const full = res.body.slots.find((s) => s.zone === 'Satellite Town' && s.day === 'Thursday');
    assert.equal(full.spaceLeft, 0);
  });

  test('filters by zone, day and material', async () => {
    assert.equal((await request(app).get('/api/slots?zone=Saddar')).body.slots.length, 2);
    assert.equal((await request(app).get('/api/slots?day=Monday')).body.slots.length, 2);
    const ewaste = (await request(app).get('/api/slots?material=ewaste')).body.slots;
    assert.ok(ewaste.length === 3 && ewaste.every((s) => s.materials.includes('ewaste')));
  });

  test('free-text search matches zones and material names', async () => {
    assert.equal((await request(app).get('/api/slots?q=westridge')).body.slots.length, 1);
    const glass = (await request(app).get('/api/slots?q=glass')).body.slots;
    assert.ok(glass.length >= 3 && glass.every((s) => s.materials.includes('glass')));
  });

  test('"only slots with space" hides full slots; regex characters are matched literally', async () => {
    const open = (await request(app).get('/api/slots?available=1')).body.slots;
    assert.equal(open.length, 7);
    assert.equal((await request(app).get('/api/slots?q=.*')).body.slots.length, 0);
  });

  test('an object-style filter (?zone[$ne]=x) is rejected with 400', async () => {
    assert.equal((await request(app).get('/api/slots?zone[$ne]=x')).status, 400);
  });

  test('single slot: 200, malformed id 400, unknown id 404', async () => {
    const id = await slotId('Westridge', 'Saturday');
    assert.equal((await request(app).get(`/api/slots/${id}`)).status, 200);
    assert.equal((await request(app).get('/api/slots/not-an-id')).status, 400);
    assert.equal((await request(app).get('/api/slots/aaaaaaaaaaaaaaaaaaaaaaaa')).status, 404);
  });

  test('/api/meta lists materials with rates and the zones', async () => {
    const res = await request(app).get('/api/meta');
    assert.equal(res.status, 200);
    assert.equal(res.body.materials.glass.rate, 10);
    assert.ok(res.body.zones.includes('Saddar'));
  });
});

describe('managing slots (coordinator only)', () => {
  test('anonymous users get 401, residents get 403', async () => {
    assert.equal((await request(app).post('/api/slots').send(newSlot())).status, 401);
    const ayesha = await asAyesha(app);
    assert.equal((await ayesha.post('/api/slots').send(newSlot())).status, 403);
    const id = await slotId('Saddar', 'Tuesday');
    assert.equal((await ayesha.put(`/api/slots/${id}`).send(newSlot())).status, 403);
    assert.equal((await ayesha.delete(`/api/slots/${id}`)).status, 403);
  });

  test('a coordinator creates a slot (201), and duplicates get 409', async () => {
    const co = await asCoordinator(app);
    const res = await co.post('/api/slots').send(newSlot());
    assert.equal(res.status, 201);
    assert.equal(res.body.slot.spaceLeft, 5);
    assert.equal((await co.post('/api/slots').send(newSlot())).status, 409);
  });

  test('invalid slot data gets 422 with field errors', async () => {
    const co = await asCoordinator(app);
    const res = await co.post('/api/slots').send({ zone: 'X', day: 'Sunday', timeRange: 'morning', capacity: 0, maxKg: 'lots', materials: ['unobtainium'] });
    assert.equal(res.status, 422);
    for (const f of ['zone', 'day', 'timeRange', 'capacity', 'maxKg']) assert.ok(res.body.errors[f], `missing error for ${f}`);
    const mat = await co.post('/api/slots').send(newSlot({ zone: 'Other', materials: ['unobtainium'] }));
    assert.equal(mat.status, 422);
    assert.ok(mat.body.errors.materials);
  });

  test('capacity cannot drop below the places already taken', async () => {
    const co = await asCoordinator(app);
    const id = await slotId('Satellite Town', 'Monday');   // 5 of 8 taken
    const res = await co.put(`/api/slots/${id}`).send({ zone: 'Satellite Town', day: 'Monday', timeRange: '09:00–11:00', capacity: 4, maxKg: 40, materials: ['paper', 'cardboard', 'plastic'] });
    assert.equal(res.status, 422);
    assert.ok(res.body.errors.capacity);
  });

  test('a slot with active requests cannot move day/time, but its capacity can change', async () => {
    const co = await asCoordinator(app);
    const ayesha = await asAyesha(app);
    const id = await slotId('Westridge', 'Saturday');
    assert.equal((await ayesha.post('/api/requests').send(body(id, { materials: ['glass'] }))).status, 201);
    const move = await co.put(`/api/slots/${id}`).send({ zone: 'Westridge', day: 'Friday', timeRange: '09:30–11:30', capacity: 8, maxKg: 55, materials: ['cardboard', 'paper', 'glass', 'metal'] });
    assert.equal(move.status, 409);
    const grow = await co.put(`/api/slots/${id}`).send({ zone: 'Westridge', day: 'Saturday', timeRange: '09:30–11:30', capacity: 9, maxKg: 55, materials: ['cardboard', 'paper', 'glass', 'metal'] });
    assert.equal(grow.status, 200);
    assert.equal(grow.body.slot.capacity, 9);
  });

  test('delete: 204 for an unused slot, 409 once it has requests, 404 for unknown', async () => {
    const co = await asCoordinator(app);
    const created = (await co.post('/api/slots').send(newSlot({ zone: 'Temporary Zone' }))).body.slot;
    assert.equal((await co.delete(`/api/slots/${created.id}`)).status, 204);
    assert.equal((await co.delete(`/api/slots/${created.id}`)).status, 404);
    const used = await slotId('Westridge', 'Saturday');
    assert.ok(await PickupRequest.exists({ slot: used }));
    assert.equal((await co.delete(`/api/slots/${used}`)).status, 409);
  });
});
