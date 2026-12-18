const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

test('login with correct admin credentials succeeds and sets session', async () => {
  const { app } = makeTestApp();
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ username: 'admin', password: 'password123' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.user.role, 'admin');
  const me = await agent.get('/api/auth/me');
  assert.strictEqual(me.status, 200);
  assert.strictEqual(me.body.user.username, 'admin');
});

test('login with wrong password returns 401', async () => {
  const { app } = makeTestApp();
  const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
  assert.strictEqual(res.status, 401);
});

test('login with unknown username returns 401', async () => {
  const { app } = makeTestApp();
  const res = await request(app).post('/api/auth/login').send({ username: 'ghost', password: 'x' });
  assert.strictEqual(res.status, 401);
});

test('/api/auth/me without session returns 401', async () => {
  const { app } = makeTestApp();
  const res = await request(app).get('/api/auth/me');
  assert.strictEqual(res.status, 401);
});

test('logout clears session', async () => {
  const { app } = makeTestApp();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username: 'admin', password: 'password123' });
  await agent.post('/api/auth/logout');
  const me = await agent.get('/api/auth/me');
  assert.strictEqual(me.status, 401);
});

test('login records an activity log row', async () => {
  const { app, db } = makeTestApp();
  await request(app).post('/api/auth/login').send({ username: 'admin', password: 'password123' });
  const count = db.prepare("SELECT COUNT(*) c FROM log_aktivitas WHERE aksi='login'").get().c;
  assert.strictEqual(count, 1);
});
