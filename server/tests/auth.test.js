import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { setup, teardown, loginAs } from './helpers.js';

let app;
before(async () => { app = await setup(); });
after(teardown);

const newUser = (over = {}) => ({ name: 'Maryam Tariq', email: 'maryam@greenloop.test', password: 'Recycle2026', ...over });

describe('registration', () => {
  test('creates a resident, sets an httpOnly cookie, never returns the hash', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser());
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'resident');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.match(res.headers['set-cookie'][0], /gl_token=.+HttpOnly/i);
    assert.match(res.headers['set-cookie'][0], /SameSite=Lax/i);
  });

  test('the password is stored as a bcrypt hash, not as text', async () => {
    const u = await User.findOne({ email: 'maryam@greenloop.test' }).select('+passwordHash');
    assert.match(u.passwordHash, /^\$2[aby]\$/);
    assert.notEqual(u.passwordHash, 'Recycle2026');
  });

  test('a "role" sent in the body is ignored (no self-promotion to coordinator)', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser({ email: 'sneaky@greenloop.test', role: 'coordinator' }));
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'resident');
  });

  test('weak password, bad email and short name get 422 with per-field messages', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Al', email: 'nope', password: 'short' });
    assert.equal(res.status, 422);
    assert.ok(res.body.errors.name && res.body.errors.email && res.body.errors.password);
  });

  test('duplicate email gets 409', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser());
    assert.equal(res.status, 409);
    assert.ok(res.body.errors.email);
  });
});

describe('login, session and logout', () => {
  test('correct credentials give 200 and a working session', async () => {
    const agent = await loginAs(app, 'ayesha@greenloop.test');
    const me = await agent.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'ayesha@greenloop.test');
  });

  test('wrong password and unknown email both get the same 401 message', async () => {
    const a = await request(app).post('/api/auth/login').send({ email: 'ayesha@greenloop.test', password: 'WrongPass1' });
    const b = await request(app).post('/api/auth/login').send({ email: 'nobody@greenloop.test', password: 'WrongPass1' });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.message, b.body.message);
  });

  test('NoSQL injection in the login body is rejected (422), never a login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 422);
    assert.equal(res.headers['set-cookie'], undefined);
  });

  test('/me without a cookie is 401', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
  });

  test('a tampered or wrongly signed token is treated as logged out (401)', async () => {
    const u = await User.findOne({ email: 'ayesha@greenloop.test' });
    const forged = jwt.sign({ sub: String(u._id), role: 'coordinator' }, 'some-other-secret');
    const res = await request(app).get('/api/auth/me').set('Cookie', `gl_token=${forged}`);
    assert.equal(res.status, 401);
  });

  test('logout clears the cookie and ends the session', async () => {
    const agent = await loginAs(app, 'bilal@greenloop.test');
    const out = await agent.post('/api/auth/logout');
    assert.equal(out.status, 204);
    assert.equal((await agent.get('/api/auth/me')).status, 401);
  });

  test('a token for a deleted user stops working', async () => {
    const reg = await request(app).post('/api/auth/register').send(newUser({ email: 'temp@greenloop.test' }));
    const cookie = reg.headers['set-cookie'][0].split(';')[0];
    await User.deleteOne({ email: 'temp@greenloop.test' });
    assert.equal((await request(app).get('/api/auth/me').set('Cookie', cookie)).status, 401);
  });
});

describe('request hygiene', () => {
  test('login attempts are rate limited (429)', async () => {
    const limited = createApp({ authRateLimit: 3 });
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await request(limited).post('/api/auth/login').send({ email: 'x@y.test', password: 'WrongPass1' })).status);
    assert.deepEqual(codes.slice(0, 3), [401, 401, 401]);
    assert.equal(codes[4], 429);
  });

  test('a browser request from another origin is refused (403)', async () => {
    const res = await request(app).post('/api/auth/login').set('Origin', 'https://evil.example').send({ email: 'ayesha@greenloop.test', password: 'Demo@12345' });
    assert.equal(res.status, 403);
  });

  test('a same-origin Origin header is accepted', async () => {
    const res = await request(app).post('/api/auth/login').set('Host', 'greenloop.test').set('Origin', 'http://greenloop.test').send({ email: 'ayesha@greenloop.test', password: 'Demo@12345' });
    assert.equal(res.status, 200);
  });

  test('a form-encoded body gets 415 and broken JSON gets 400', async () => {
    const form = await request(app).post('/api/auth/login').type('form').send('email=a&password=b');
    assert.equal(form.status, 415);
    const broken = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    assert.equal(broken.status, 400);
  });

  test('unknown API routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.ok, false);
  });

  test('security headers are present and the framework is not advertised', async () => {
    const res = await request(app).get('/api/health');
    assert.ok(res.headers['content-security-policy']);
    assert.equal(res.headers['x-powered-by'], undefined);
  });
});
