const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');
const { getFlaggedSiswa } = require('../server/lib/early-warning');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('getFlaggedSiswa flags STD-003 with both reasons', () => {
  const { db } = makeTestApp();
  const flagged = getFlaggedSiswa(db);
  const rian = flagged.find(f => f.nisn === '0061234503');
  assert.ok(rian, 'STD-003 (0061234503) should be flagged');
  assert.ok(rian.reasons.includes('nilai_di_bawah_kkm'));
  assert.ok(rian.reasons.includes('alpa_berlebih'));
});

test('admin sees STD-003 via /api/early-warning', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const res = await agent.get('/api/nilai/early-warning');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.some(f => f.nisn === '0061234503'));
});

test('siswa cannot access early-warning', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '0051234501', 'siswa123');
  const res = await agent.get('/api/nilai/early-warning');
  assert.strictEqual(res.status, 403);
});

test('orangtua early-warning excludes children not theirs', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'orangtua1', 'ortu123');
  const res = await agent.get('/api/nilai/early-warning');
  assert.strictEqual(res.status, 200);
  assert.ok(!res.body.some(f => f.nisn === '0061234503'));
});

test('guru can update nilai but not delete', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const list = await agent.get('/api/nilai?nisn=0051234501');
  const row = list.body[0];
  const put = await agent.put(`/api/nilai/${row.id}`).send({ nilai_tugas: 90, nilai_uts: 90, nilai_uas: 90, nilai_akhir: 90, predikat: 'A' });
  assert.strictEqual(put.status, 200);
  const del = await agent.delete(`/api/nilai/${row.id}`);
  assert.strictEqual(del.status, 403);
});
