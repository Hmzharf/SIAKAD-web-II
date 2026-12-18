const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('guru can read kelas but not write', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const get = await agent.get('/api/kelas');
  assert.strictEqual(get.status, 200);
  assert.strictEqual(get.body.length, 6);
  const post = await agent.post('/api/kelas').send({ id: 'X', nama: 'X' });
  assert.strictEqual(post.status, 403);
});

test('admin has full kelas CRUD with activity log', async () => {
  const { app, db } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const post = await agent.post('/api/kelas').send({ id: 'KLS-999', kode: 'X', nama: 'X Baru', tingkat: 'X', jurusan: 'RPL', wali_kelas: 'Test', jumlah_siswa: 0, kapasitas: 36, ruangan: 'R1' });
  assert.strictEqual(post.status, 201);
  const put = await agent.put('/api/kelas/KLS-999').send({ kode: 'X', nama: 'X Edited', tingkat: 'X', jurusan: 'RPL', wali_kelas: 'Test', jumlah_siswa: 1, kapasitas: 36, ruangan: 'R1' });
  assert.strictEqual(put.status, 200);
  const del = await agent.delete('/api/kelas/KLS-999');
  assert.strictEqual(del.status, 200);
  const logs = db.prepare("SELECT aksi FROM log_aktivitas WHERE aksi LIKE '%_kelas'").all();
  assert.strictEqual(logs.length, 3);
});
