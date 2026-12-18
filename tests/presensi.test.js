const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('siswa can read own presensi, not others', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '0051234501', 'siswa123');
  const own = await agent.get('/api/presensi?nisn=0051234501');
  assert.strictEqual(own.status, 200);
  const other = await agent.get('/api/presensi?nisn=0061234503');
  assert.strictEqual(other.status, 403);
});

test('guru can create presensi but not delete; admin can delete', async () => {
  const { app, db } = makeTestApp();
  const guruAgent = await loginAgent(app, '198503152010011002', 'guru123');
  const post = await guruAgent.post('/api/presensi').send({ nisn: '0051234501', tanggal: '2026-01-01', status: 'Hadir' });
  assert.strictEqual(post.status, 201);
  const logCount = db.prepare("SELECT COUNT(*) c FROM log_aktivitas WHERE aksi='create_presensi'").get().c;
  assert.strictEqual(logCount, 1);
  const guruDel = await guruAgent.delete(`/api/presensi/${post.body.id}`);
  assert.strictEqual(guruDel.status, 403);
  const adminAgent = await loginAgent(app, 'admin', 'password123');
  const adminDel = await adminAgent.delete(`/api/presensi/${post.body.id}`);
  assert.strictEqual(adminDel.status, 200);
});
