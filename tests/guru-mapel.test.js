const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { makeTestApp } = require('./helpers/make-test-app');

async function loginAgent(app, username, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ username, password });
  return agent;
}

test('guru sees only own assignments via /api/guru-mapel', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const res = await agent.get('/api/guru-mapel');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.length > 0);
  assert.ok(res.body.every((row) => row.guru_nip === '198503152010011002'));
});

test('guru cannot create a guru_mapel assignment', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const res = await agent.post('/api/guru-mapel').send({ guru_nip: '198503152010011002', id_mapel: 'MPL-002', id_kelas: 'KLS-001' });
  assert.strictEqual(res.status, 403);
});

test('admin can assign and remove a guru_mapel row', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, 'admin', 'password123');
  const created = await agent.post('/api/guru-mapel').send({ guru_nip: '198811042014031001', id_mapel: 'MPL-002', id_kelas: 'KLS-003' });
  assert.strictEqual(created.status, 201);
  const del = await agent.delete(`/api/guru-mapel/${created.body.id}`);
  assert.strictEqual(del.status, 200);
});

test('guru without assignment for a mapel cannot write nilai for it', async () => {
  const { app, db } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  // This guru is only assigned MPL-001; MPL-002 (Basis Data) belongs to another teacher.
  const post = await agent.post('/api/nilai').send({
    nisn: '0051234501', id_mapel: 'MPL-002', nilai_tugas: 80, nilai_uts: 80, nilai_uas: 80, nilai_akhir: 80, predikat: 'B',
  });
  assert.strictEqual(post.status, 403);
});

test('guru with assignment can write nilai for their own mapel', async () => {
  const { app } = makeTestApp();
  const agent = await loginAgent(app, '198503152010011002', 'guru123');
  const post = await agent.post('/api/nilai').send({
    nisn: '0051234501', id_mapel: 'MPL-001', nilai_tugas: 90, nilai_uts: 90, nilai_uas: 90, nilai_akhir: 90, predikat: 'A',
  });
  assert.strictEqual(post.status, 201);
});
