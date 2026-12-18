const express = require('express');
const { logActivity } = require('../lib/activity-log');
const { canAccessNisn, childNisnsFor } = require('./siswa');
const { getFlaggedSiswa } = require('../lib/early-warning');

function guruCanTeachMapel(db, guruNip, idMapel) {
  const row = db.prepare('SELECT 1 FROM guru_mapel WHERE guru_nip = ? AND id_mapel = ? LIMIT 1').get(guruNip, idMapel);
  return !!row;
}

function nilaiRouter(db) {
  const router = express.Router();

  router.get('/mata-pelajaran', (req, res) => {
    res.json(db.prepare('SELECT * FROM mata_pelajaran').all());
  });

  router.get('/early-warning', (req, res) => {
    const user = req.session.user;
    if (user.role === 'siswa') return res.status(403).json({ error: 'Tidak diizinkan' });
    if (user.role === 'orangtua') {
      const nisnList = childNisnsFor(db, user.id);
      return res.json(getFlaggedSiswa(db, { nisnList }));
    }
    return res.json(getFlaggedSiswa(db));
  });

  router.get('/', (req, res) => {
    const user = req.session.user;
    const queryNisn = req.query.nisn;
    if (user.role === 'admin' || user.role === 'guru') {
      if (queryNisn) return res.json(db.prepare('SELECT * FROM nilai WHERE nisn = ?').all(queryNisn));
      return res.json(db.prepare('SELECT * FROM nilai').all());
    }
    if (user.role === 'siswa') {
      if (queryNisn && queryNisn !== user.nisn) return res.status(403).json({ error: 'Tidak diizinkan' });
      return res.json(db.prepare('SELECT * FROM nilai WHERE nisn = ?').all(user.nisn));
    }
    if (user.role === 'orangtua') {
      if (!queryNisn || !canAccessNisn(db, user, queryNisn)) {
        return res.status(403).json({ error: 'Tidak diizinkan' });
      }
      return res.json(db.prepare('SELECT * FROM nilai WHERE nisn = ?').all(queryNisn));
    }
    return res.status(403).json({ error: 'Tidak diizinkan' });
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    if (!['admin', 'guru'].includes(user.role)) return res.status(403).json({ error: 'Tidak diizinkan' });
    const b = req.body || {};
    if (user.role === 'guru' && !guruCanTeachMapel(db, user.nip, b.id_mapel)) {
      return res.status(403).json({ error: 'Anda tidak mengajar mata pelajaran ini' });
    }
    const info = db.prepare('INSERT INTO nilai (nisn, id_mapel, nilai_tugas, nilai_uts, nilai_uas, nilai_akhir, predikat) VALUES (?,?,?,?,?,?,?)')
      .run(b.nisn, b.id_mapel, b.nilai_tugas, b.nilai_uts, b.nilai_uas, b.nilai_akhir, b.predikat);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_nilai', deskripsi: `Menambah nilai untuk ${b.nisn}` });
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.put('/:id', (req, res) => {
    const user = req.session.user;
    if (!['admin', 'guru'].includes(user.role)) return res.status(403).json({ error: 'Tidak diizinkan' });
    const existing = db.prepare('SELECT id_mapel FROM nilai WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Nilai tidak ditemukan' });
    if (user.role === 'guru' && !guruCanTeachMapel(db, user.nip, existing.id_mapel)) {
      return res.status(403).json({ error: 'Anda tidak mengajar mata pelajaran ini' });
    }
    const b = req.body || {};
    db.prepare('UPDATE nilai SET nilai_tugas=?, nilai_uts=?, nilai_uas=?, nilai_akhir=?, predikat=? WHERE id=?')
      .run(b.nilai_tugas, b.nilai_uts, b.nilai_uas, b.nilai_akhir, b.predikat, req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'update_nilai', deskripsi: `Mengubah nilai id ${req.params.id}` });
    res.json({ id: Number(req.params.id) });
  });

  router.delete('/:id', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menghapus nilai' });
    db.prepare('DELETE FROM nilai WHERE id=?').run(req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_nilai', deskripsi: `Menghapus nilai id ${req.params.id}` });
    res.json({ id: Number(req.params.id) });
  });

  return router;
}

module.exports = { nilaiRouter };
