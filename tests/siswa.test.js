const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('admin can list all siswa', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const res = await agent.get('/api/siswa');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 6);
});

test('siswa sees only own row', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '0051234501', 'siswa123');
  const res = await agent.get('/api/siswa');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 1);
  assert.strictEqual(res.body[0].nisn, '0051234501');
});

test('siswa requesting another nisn gets 403', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '0051234501', 'siswa123');
  const res = await agent.get('/api/siswa/0061234503');
  assert.strictEqual(res.status, 403);
});

test('guru can list all siswa but cannot POST', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const list = await agent.get('/api/siswa');
  assert.strictEqual(list.status, 200);
  assert.strictEqual(list.body.length, 6);
  const post = await agent.post('/api/siswa').send({ nisn: '9999999999', nama: 'Test' });
  assert.strictEqual(post.status, 403);
});

test('admin POST then DELETE round-trip with activity log', async () => {
  const { app, db } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const post = await agent.post('/api/siswa').send({
    nisn: '9999999999', nama: 'Siswa Baru', gender: 'L', kelas: 'X A',
    jurusan: 'RPL', no_hp: '080000000', alamat: 'Jl. Test', status: 'Aktif'
  });
  assert.strictEqual(post.status, 201);
  const del = await agent.delete('/api/siswa/9999999999');
  assert.strictEqual(del.status, 200);
  const logs = db.prepare("SELECT aksi FROM log_aktivitas WHERE aksi IN ('create_siswa','delete_siswa')").all();
  assert.strictEqual(logs.length, 2);
});
