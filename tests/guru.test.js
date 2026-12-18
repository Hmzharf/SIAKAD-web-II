const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('guru cannot access /api/guru at all', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const res = await agent.get('/api/guru');
  assert.strictEqual(res.status, 403);
});

test('siswa and orangtua cannot access /api/guru', async () => {
  const { app } = makeTestApp();
  const siswaAgent = await loginAgent(app, '0051234501', 'siswa123');
  assert.strictEqual((await siswaAgent.get('/api/guru')).status, 403);
  const ortuAgent = await loginAgent(app, 'orangtua1', 'ortu123');
  assert.strictEqual((await ortuAgent.get('/api/guru')).status, 403);
});

test('admin has full guru CRUD', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const list = await agent.get('/api/guru');
  assert.strictEqual(list.status, 200);
  assert.strictEqual(list.body.length, 6);
  const post = await agent.post('/api/guru').send({ nip: '999', nama: 'Guru Baru', gender: 'L', mapel: 'Test', no_hp: '080', email: 'x@x.com', status: 'Honorer', kepegawaian: 'Aktif' });
  assert.strictEqual(post.status, 201);
  const del = await agent.delete('/api/guru/999');
  assert.strictEqual(del.status, 200);
});
