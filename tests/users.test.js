const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('non-admin cannot access /api/users', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const res = await agent.get('/api/users');
  assert.strictEqual(res.status, 403);
});

test('admin can list, create, and update a user account', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');

  const list = await agent.get('/api/users');
  assert.strictEqual(list.status, 200);
  assert.strictEqual(list.body.length, 4);

  const created = await agent.post('/api/users').send({
    username: '0061234504',
    password: 'siswabaru123',
    role: 'siswa',
    nisn: '0061234504',
    nama: 'Siti Nurhaliza Zahra',
  });
  assert.strictEqual(created.status, 201);
  assert.ok(created.body.id);

  const updated = await agent.put(`/api/users/${created.body.id}`).send({ status_aktif: 'Nonaktif' });
  assert.strictEqual(updated.status, 200);

  const listAfter = await agent.get('/api/users');
  const row = listAfter.body.find((u) => u.id === created.body.id);
  assert.strictEqual(row.status_aktif, 'Nonaktif');
});

test('creating an orangtua account links children via wali_siswa', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');

  const created = await agent.post('/api/users').send({
    username: 'orangtua2',
    password: 'ortu456',
    role: 'orangtua',
    nama: 'Orang Tua Dua',
    anakNisn: ['0061234503', '0061234504'],
  });
  assert.strictEqual(created.status, 201);

  const list = await agent.get('/api/users');
  const row = list.body.find((u) => u.id === created.body.id);
  assert.strictEqual(row.anak.length, 2);

  const ortuAgent = await loginAgent(app, 'orangtua2', 'ortu456');
  const anak = await ortuAgent.get('/api/ortu/anak');
  assert.strictEqual(anak.status, 200);
  assert.strictEqual(anak.body.length, 2);
});

test('duplicate username is rejected with 409', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const res = await agent.post('/api/users').send({ username: 'admin', password: 'x', role: 'admin' });
  assert.strictEqual(res.status, 409);
});
