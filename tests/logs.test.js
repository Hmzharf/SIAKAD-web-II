const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('admin sees login log row via /api/logs', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const res = await agent.get('/api/logs');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.some(l => l.aksi === 'login'));
});

test('non-admin roles get 403 on /api/logs', async () => {
  const { app } = makeTestApp();
  for (const [u, p] of [['198503152010011002', 'guru123'], ['0051234501', 'siswa123'], ['orangtua1', 'ortu123']]) {
    const agent = await loginAgent(app, u, p);
    const res = await agent.get('/api/logs');
    assert.strictEqual(res.status, 403);
  }
});
