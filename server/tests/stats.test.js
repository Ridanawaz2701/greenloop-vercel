import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, asAyesha, asBilal, asCoordinator, slotId, body } from './helpers.js';

let app, ayesha, bilal, co;
before(async () => {
  app = await setup();
  [ayesha, bilal, co] = await Promise.all([asAyesha(app), asBilal(app), asCoordinator(app)]);
});
after(teardown);

describe('statistics (MongoDB aggregation)', () => {
  test('public stats need no login and contain no personal data', async () => {
    const res = await request(app).get('/api/stats/public');
    assert.equal(res.status, 200);
    assert.equal(res.body.stats.pickupsCollected, 0);
    assert.equal(res.body.stats.zones.length, 5);
    // seeded places: (8-5)+(6-6)+(10-4)+(12-9)+(5-2)+(8-7)+(6-1)+(10-3) = 28
    assert.equal(res.body.stats.openPlaces, 28);
    assert.ok(!JSON.stringify(res.body).includes('@'));
  });

  test('my stats and the summary are protected: 401 anonymous, 403 for a resident on the summary', async () => {
    assert.equal((await request(app).get('/api/stats/me')).status, 401);
    assert.equal((await request(app).get('/api/stats/summary')).status, 401);
    assert.equal((await ayesha.get('/api/stats/summary')).status, 403);
  });

  test('numbers follow the workflow', async () => {
    const saddar = await slotId('Saddar', 'Tuesday');
    const west = await slotId('Westridge', 'Saturday');
    const a = (await ayesha.post('/api/requests').send(body(saddar, { materials: ['paper', 'metal'], weight: 20 }))).body.request;   // 10x40 + 10x120 = 1600
    await bilal.post('/api/requests').send(body(west, { phone: '0321-0000009', name: 'Bilal Ahmed', materials: ['glass'], weight: 15 }));

    let s = (await co.get('/api/stats/summary')).body.stats;
    assert.equal(s.counts.pending, 2);
    assert.equal(s.needsReview, 2);
    assert.equal(s.kgCollected, 0);

    await co.patch(`/api/requests/${a.id}/status`).send({ status: 'confirmed' });
    await co.patch(`/api/requests/${a.id}/status`).send({ status: 'collected' });

    s = (await co.get('/api/stats/summary')).body.stats;
    assert.equal(s.counts.collected, 1);
    assert.equal(s.kgCollected, 20);
    assert.equal(s.creditIssued, 1600);
    const metal = s.byMaterial.find((m) => m.code === 'metal');
    assert.equal(metal.kg, 10);
    assert.equal(s.byZone.find((z) => z.zone === 'Westridge').requests, 1);

    const mine = (await ayesha.get('/api/stats/me')).body.stats;
    assert.equal(mine.kgRecycled, 20);
    assert.equal(mine.creditEarned, 1600);
    const theirs = (await bilal.get('/api/stats/me')).body.stats;
    assert.equal(theirs.kgRecycled, 0);          // my numbers never include other people's
    assert.equal(theirs.counts.pending, 1);

    const pub = (await request(app).get('/api/stats/public')).body.stats;
    assert.equal(pub.pickupsCollected, 1);
    assert.equal(pub.kgCollected, 20);
  });
});
