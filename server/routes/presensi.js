const express = require('express');
const { logActivity } = require('../lib/activity-log');
const { canAccessNisn } = require('./siswa');

function presensiRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const user = req.session.user;
    const queryNisn = req.query.nisn;
    if (user.role === 'admin' || user.role === 'guru') {
      if (queryNisn) return res.json(db.prepare('SELECT * FROM presensi WHERE nisn = ?').all(queryNisn));
      return res.json(db.prepare('SELECT * FROM presensi').all());
    }
    if (user.role === 'siswa') {
      if (queryNisn && queryNisn !== user.nisn) return res.status(403).json({ error: 'Tidak diizinkan' });
      return res.json(db.prepare('SELECT * FROM presensi WHERE nisn = ?').all(user.nisn));
    }
    if (user.role === 'orangtua') {
      if (!queryNisn || !canAccessNisn(db, user, queryNisn)) return res.status(403).json({ error: 'Tidak diizinkan' });
      return res.json(db.prepare('SELECT * FROM presensi WHERE nisn = ?').all(queryNisn));
    }
    return res.status(403).json({ error: 'Tidak diizinkan' });
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    if (!['admin', 'guru'].includes(user.role)) return res.status(403).json({ error: 'Tidak diizinkan' });
    const b = req.body || {};
    const info = db.prepare('INSERT INTO presensi (nisn, tanggal, status) VALUES (?,?,?)').run(b.nisn, b.tanggal, b.status);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_presensi', deskripsi: `Menambah presensi ${b.nisn} (${b.status})` });
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  router.delete('/:id', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menghapus presensi' });
    db.prepare('DELETE FROM presensi WHERE id=?').run(req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_presensi', deskripsi: `Menghapus presensi id ${req.params.id}` });
    res.json({ id: Number(req.params.id) });
  });

  return router;
}

module.exports = { presensiRouter };
