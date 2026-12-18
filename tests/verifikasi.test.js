const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('admin can issue a verifikasi token for any nisn', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const res = await agent.post('/api/laporan/0051234501/verifikasi').send({ semester: 'Ganjil', tahunAjaran: '2026/2027' });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.token);
});

test('siswa can issue token for own nisn, not for others', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '0051234501', 'siswa123');
  const own = await agent.post('/api/laporan/0051234501/verifikasi').send({ semester: 'Ganjil', tahunAjaran: '2026/2027' });
  assert.strictEqual(own.status, 200);
  const other = await agent.post('/api/laporan/0061234503/verifikasi').send({ semester: 'Ganjil', tahunAjaran: '2026/2027' });
  assert.strictEqual(other.status, 403);
});

test('public verify endpoint: no session needed, valid and invalid tokens', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const issued = await agent.post('/api/laporan/0051234501/verifikasi').send({ semester: 'Ganjil', tahunAjaran: '2026/2027' });
  const token = issued.body.token;

  const valid = await request(app).get(`/api/verifikasi/${token}`);
  assert.strictEqual(valid.status, 200);
  assert.strictEqual(valid.body.valid, true);
  assert.ok(valid.body.nama);

  const invalid = await request(app).get('/api/verifikasi/not-a-real-token');
  assert.strictEqual(invalid.status, 200);
  assert.strictEqual(invalid.body.valid, false);
});
