import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { PickupRequest } from '../src/models/PickupRequest.js';
import { Slot } from '../src/models/Slot.js';
import { setup, teardown, loginAs, asAyesha, asBilal, asCoordinator, slotId, body, spaceLeft } from './helpers.js';

let app, ayesha, bilal, co, SAT_MON, SADDAR_TUE, SAT_THU, BAHRIA_MON, BAHRIA_WED, WEST_SAT;
before(async () => {
  app = await setup();
  [ayesha, bilal, co] = await Promise.all([asAyesha(app), asBilal(app), asCoordinator(app)]);
  SAT_MON = await slotId('Satellite Town', 'Monday');        // 3 places left, max 40 kg, paper/cardboard/plastic
  SADDAR_TUE = await slotId('Saddar', 'Tuesday');            // 6 left, max 60, paper/cardboard/metal/ewaste
  SAT_THU = await slotId('Satellite Town', 'Thursday');      // full
  BAHRIA_MON = await slotId('Bahria Town Phase 4', 'Monday'); // 7 left, paper/cardboard
  BAHRIA_WED = await slotId('Bahria Town Phase 4', 'Wednesday'); // plastic/glass/metal
  WEST_SAT = await slotId('Westridge', 'Saturday');
});
after(teardown);

describe('creating a request', () => {
  test('201: pending, credit calculated by the server, a place is taken', async () => {
    const before = await spaceLeft(app, SADDAR_TUE);
    const res = await ayesha.post('/api/requests').send(body(SADDAR_TUE, { materials: ['paper', 'cardboard'], weight: 20 }));
    assert.equal(res.status, 201);
    const r = res.body.request;
    assert.equal(r.status, 'pending');
    assert.equal(r.credit, 700);                  // 10 kg x Rs40 + 10 kg x Rs30
    assert.equal(r.phone, '03001234567');          // stored without the dash
    assert.equal(r.zone, 'Saddar');
    assert.equal(await spaceLeft(app, SADDAR_TUE), before - 1);
  });

  test('401 without a login', async () => {
    assert.equal((await request(app).post('/api/requests').send(body(SADDAR_TUE))).status, 401);
  });

  test('403 for a coordinator (only residents book pickups)', async () => {
    assert.equal((await co.post('/api/requests').send(body(SADDAR_TUE))).status, 403);
  });

  test('422 with an error per field for empty and wrongly typed input', async () => {
    const empty = await bilal.post('/api/requests').send({});
    assert.equal(empty.status, 422);
    for (const f of ['name', 'phone', 'address', 'slotId', 'materials', 'weight']) assert.ok(empty.body.errors[f], `missing ${f}`);
    const types = await bilal.post('/api/requests').send({ name: ['x'], phone: 12345, address: {}, slotId: 7, materials: 'paper', weight: 'heavy', notes: [] });
    assert.equal(types.status, 422);
    assert.ok(types.body.errors.name && types.body.errors.weight && types.body.errors.materials);
  });

  test('422 for weight out of range, bad phone and unknown slot or material', async () => {
    const r1 = await bilal.post('/api/requests').send(body(BAHRIA_MON, { weight: 500, phone: '12345' }));
    assert.ok(r1.body.errors.weight && r1.body.errors.phone);
    const r2 = await bilal.post('/api/requests').send(body('aaaaaaaaaaaaaaaaaaaaaaaa', { phone: '0311-0000001' }));
    assert.equal(r2.status, 422);
    assert.ok(r2.body.errors.slotId);
    const r3 = await bilal.post('/api/requests').send(body(BAHRIA_MON, { phone: '0311-0000001', materials: ['plutonium'] }));
    assert.ok(r3.body.errors.materials);
  });

  test('422: fully booked slot, unaccepted material, overweight load', async () => {
    const full = await bilal.post('/api/requests').send(body(SAT_THU, { phone: '0311-0000002', materials: ['glass'] }));
    assert.equal(full.status, 422);
    assert.match(full.body.errors.slotId, /fully booked/i);
    const mat = await bilal.post('/api/requests').send(body(BAHRIA_MON, { phone: '0311-0000003', materials: ['glass'] }));
    assert.match(mat.body.errors.materials, /does not accept/i);
    const heavy = await bilal.post('/api/requests').send(body(SAT_MON, { phone: '0311-0000004', weight: 41 }));
    assert.match(heavy.body.errors.weight, /limit of 40 kg/);
  });

  test('422: the same phone cannot book the same slot twice, nor two slots on one day', async () => {
    const first = await bilal.post('/api/requests').send(body(SAT_MON, { phone: '0322-1111111', name: 'Bilal Ahmed' }));
    assert.equal(first.status, 201);
    const dup = await bilal.post('/api/requests').send(body(SAT_MON, { phone: '0322-1111111', name: 'Bilal Ahmed' }));
    assert.equal(dup.status, 422);
    assert.match(dup.body.errors.slotId, /already has a request for this slot/);
    const clash = await bilal.post('/api/requests').send(body(BAHRIA_MON, { phone: '0322-1111111', name: 'Bilal Ahmed' }));
    assert.equal(clash.status, 422);
    assert.match(clash.body.errors.slotId, /Time clash/);
  });

  test('text such as <script> is stored as plain text, never interpreted', async () => {
    const res = await bilal.post('/api/requests').send(body(BAHRIA_WED, { phone: '0333-2222222', name: '<script>alert(1)</script>', materials: ['plastic'] }));
    assert.equal(res.status, 201);
    assert.equal(res.body.request.name, '<script>alert(1)</script>');
    assert.match(res.headers['content-type'], /application\/json/);
  });
});

describe('ownership', () => {
  let mine;
  before(async () => {
    mine = (await ayesha.post('/api/requests').send(body(BAHRIA_MON, { phone: '0300-9998887', materials: ['paper'] }))).body.request;
  });

  test('the owner can read, and the list only holds their own requests', async () => {
    assert.equal((await ayesha.get(`/api/requests/${mine.id}`)).status, 200);
    const list = (await ayesha.get('/api/requests')).body.requests;
    assert.ok(list.length >= 1 && list.every((r) => r.phone.startsWith('0300')));
    assert.ok(!list.some((r) => r.phone === '03221111111'));
  });

  test("another resident gets 403 on read, edit and delete of someone else's request", async () => {
    assert.equal((await bilal.get(`/api/requests/${mine.id}`)).status, 403);
    assert.equal((await bilal.put(`/api/requests/${mine.id}`).send(body(BAHRIA_MON, { phone: '0300-9998887' }))).status, 403);
    assert.equal((await bilal.delete(`/api/requests/${mine.id}`)).status, 403);
    assert.ok(await PickupRequest.exists({ _id: mine.id }));   // still there
  });

  test("another resident's list does not contain it", async () => {
    const list = (await bilal.get('/api/requests')).body.requests;
    assert.ok(!list.some((r) => r.id === mine.id));
  });

  test('anonymous users get 401 on every request endpoint', async () => {
    for (const [m, u] of [['get', '/api/requests'], ['get', `/api/requests/${mine.id}`], ['put', `/api/requests/${mine.id}`], ['delete', `/api/requests/${mine.id}`], ['patch', `/api/requests/${mine.id}/status`]]) {
      assert.equal((await request(app)[m](u).send({})).status, 401, `${m} ${u}`);
    }
  });

  test('the owner edits a pending request: values and credit change (200)', async () => {
    const res = await ayesha.put(`/api/requests/${mine.id}`).send(body(BAHRIA_MON, { phone: '0300-9998887', materials: ['paper', 'cardboard'], weight: 30, notes: 'Gate 2' }));
    assert.equal(res.status, 200);
    assert.equal(res.body.request.credit, 1050);   // 15 kg x 40 + 15 kg x 30
    assert.equal(res.body.request.notes, 'Gate 2');
  });

  test('moving the request to another slot returns the old place and takes a new one', async () => {
    const mov = (await ayesha.post('/api/requests').send(body(SADDAR_TUE, { phone: '0300-5550001', materials: ['metal'] }))).body.request;
    const [oldBefore, newBefore] = [await spaceLeft(app, SADDAR_TUE), await spaceLeft(app, WEST_SAT)];
    const res = await ayesha.put(`/api/requests/${mov.id}`).send(body(WEST_SAT, { phone: '0300-5550001', materials: ['metal'] }));
    assert.equal(res.status, 200);
    assert.equal(await spaceLeft(app, SADDAR_TUE), oldBefore + 1);
    assert.equal(await spaceLeft(app, WEST_SAT), newBefore - 1);
  });

  test('validation also applies to edits (422)', async () => {
    const res = await ayesha.put(`/api/requests/${mine.id}`).send(body(BAHRIA_MON, { phone: '0300-9998887', weight: 0 }));
    assert.equal(res.status, 422);
  });

  test('cancelling returns the place; a second cancel is 404; a bad id is 400', async () => {
    const r = (await ayesha.post('/api/requests').send(body(BAHRIA_WED, { phone: '0300-5550002', materials: ['glass'] }))).body.request;
    const before = await spaceLeft(app, BAHRIA_WED);
    assert.equal((await ayesha.delete(`/api/requests/${r.id}`)).status, 204);
    assert.equal(await spaceLeft(app, BAHRIA_WED), before + 1);
    assert.equal((await ayesha.delete(`/api/requests/${r.id}`)).status, 404);
    assert.equal((await ayesha.delete('/api/requests/xyz')).status, 400);
  });
});

describe('coordinator workflow', () => {
  let r;
  before(async () => {
    r = (await bilal.post('/api/requests').send(body(SADDAR_TUE, { phone: '0344-3333333', name: 'Bilal Ahmed', materials: ['ewaste'], weight: 5 }))).body.request;
  });

  test('a resident cannot change a status (403)', async () => {
    assert.equal((await bilal.patch(`/api/requests/${r.id}/status`).send({ status: 'confirmed' })).status, 403);
  });

  test('the coordinator sees everyone\'s requests, with the owner, and can filter and page', async () => {
    const all = (await co.get('/api/requests?limit=3&page=1')).body;
    assert.equal(all.requests.length, 3);
    assert.ok(all.total > 3 && all.pages >= 2);
    assert.ok(all.requests[0].user?.email);
    const pending = (await co.get('/api/requests?status=pending&zone=Saddar')).body.requests;
    assert.ok(pending.length >= 1 && pending.every((x) => x.status === 'pending' && x.zone === 'Saddar'));
    const found = (await co.get('/api/requests?q=0344-333')).body.requests;
    assert.equal(found.length, 0);                       // phone is stored without a dash
    assert.equal((await co.get('/api/requests?q=03443333333')).body.requests.length, 1);
    assert.equal((await co.get('/api/requests?status=bogus')).status, 400);
  });

  test('pending → confirmed → collected, with history; collected frees the place', async () => {
    const taken = await spaceLeft(app, SADDAR_TUE);
    const c1 = await co.patch(`/api/requests/${r.id}/status`).send({ status: 'confirmed', note: 'See you Tuesday' });
    assert.equal(c1.status, 200);
    assert.equal(c1.body.request.status, 'confirmed');
    assert.equal(await spaceLeft(app, SADDAR_TUE), taken);   // still holds its place
    const c2 = await co.patch(`/api/requests/${r.id}/status`).send({ status: 'collected' });
    assert.equal(c2.status, 200);
    assert.deepEqual(c2.body.request.statusHistory.map((h) => h.status), ['pending', 'confirmed', 'collected']);
    assert.equal(await spaceLeft(app, SADDAR_TUE), taken + 1);
  });

  test('illegal transitions get 409 and invalid statuses get 422', async () => {
    const res = await co.patch(`/api/requests/${r.id}/status`).send({ status: 'confirmed' });   // collected is final
    assert.equal(res.status, 409);
    assert.equal(res.body.code, 'bad_transition');
    assert.equal((await co.patch(`/api/requests/${r.id}/status`).send({ status: 'pending' })).status, 422);
    assert.equal((await co.patch('/api/requests/aaaaaaaaaaaaaaaaaaaaaaaa/status').send({ status: 'confirmed' })).status, 404);
  });

  test('a collected pickup is kept: residents get 409 on delete, coordinators can remove it', async () => {
    assert.equal((await bilal.delete(`/api/requests/${r.id}`)).status, 409);
    assert.equal((await co.delete(`/api/requests/${r.id}`)).status, 204);
  });

  test('rejecting frees the place, and a rejected or confirmed request can no longer be edited (409)', async () => {
    const n = (await bilal.post('/api/requests').send(body(BAHRIA_MON, { phone: '0355-4444444', name: 'Bilal Ahmed' }))).body.request;
    const taken = await spaceLeft(app, BAHRIA_MON);
    const rej = await co.patch(`/api/requests/${n.id}/status`).send({ status: 'rejected', note: 'Outside the service area' });
    assert.equal(rej.status, 200);
    assert.equal(await spaceLeft(app, BAHRIA_MON), taken + 1);
    assert.equal((await bilal.put(`/api/requests/${n.id}`).send(body(BAHRIA_MON, { phone: '0355-4444444' }))).status, 409);
    // the phone is free again, so the same person can book the slot again
    assert.equal((await bilal.post('/api/requests').send(body(BAHRIA_MON, { phone: '0355-4444444', name: 'Bilal Ahmed' }))).status, 201);
  });
});

describe('concurrency', () => {
  test('six people racing for the last place: exactly one wins, the slot never overbooks', async () => {
    const created = await co.post('/api/slots').send({ zone: 'Race Zone', day: 'Friday', timeRange: '07:00–08:00', capacity: 1, maxKg: 50, materials: ['paper'] });
    const id = created.body.slot.id;
    const people = await Promise.all([1, 2, 3, 4, 5, 6].map(async (i) => {
      const email = `racer${i}@greenloop.test`;
      const agent = request.agent(app);
      const reg = await agent.post('/api/auth/register').send({ name: `Racer Number ${i}`, email, password: 'Racing2026' });
      assert.equal(reg.status, 201);
      return agent;
    }));
    const results = await Promise.all(people.map((a, i) => a.post('/api/requests').send(body(id, { name: `Racer Number ${i + 1}`, phone: `03${i + 1}0-5550000`, materials: ['paper'] }))));
    const wins = results.filter((x) => x.status === 201).length;
    assert.equal(wins, 1, results.map((x) => x.status).join(','));
    assert.ok(results.filter((x) => x.status !== 201).every((x) => x.status === 422));
    const slot = await Slot.findById(id);
    assert.equal(slot.booked, 1);
    assert.equal(await PickupRequest.countDocuments({ slot: id, active: true }), 1);
  });
});
