const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('orangtua1 sees both linked anak', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'orangtua1', 'ortu123');
  const res = await agent.get('/api/ortu/anak');
  assert.strictEqual(res.status, 200);
  const nisns = res.body.map(a => a.nisn).sort();
  assert.deepStrictEqual(nisns, ['0051234501', '0051234502']);
});

test('orangtua can read own anak rapor, not other siswa', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'orangtua1', 'ortu123');
  const own = await agent.get('/api/ortu/anak/0051234501/rapor');
  assert.strictEqual(own.status, 200);
  const notOwn = await agent.get('/api/ortu/anak/0061234503/rapor');
  assert.strictEqual(notOwn.status, 403);
});

test('guru cannot access /api/ortu at all', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const res = await agent.get('/api/ortu/anak');
  assert.strictEqual(res.status, 403);
});
