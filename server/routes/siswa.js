const express = require('express');
const { logActivity } = require('../lib/activity-log');

function childNisnsFor(db, userId) {
  return db.prepare('SELECT nisn FROM wali_siswa WHERE user_id = ?').all(userId).map(r => r.nisn);
}

function canAccessNisn(db, user, nisn) {
  if (user.role === 'admin' || user.role === 'guru') return true;
  if (user.role === 'siswa') return user.nisn === nisn;
  if (user.role === 'orangtua') return childNisnsFor(db, user.id).includes(nisn);
  return false;
}

function siswaRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const user = req.session.user;
    if (user.role === 'admin' || user.role === 'guru') {
      return res.json(db.prepare('SELECT * FROM siswa').all());
    }
    if (user.role === 'siswa') {
      return res.json(db.prepare('SELECT * FROM siswa WHERE nisn = ?').all(user.nisn));
    }
    if (user.role === 'orangtua') {
      const nisns = childNisnsFor(db, user.id);
      if (nisns.length === 0) return res.json([]);
      const placeholders = nisns.map(() => '?').join(',');
      return res.json(db.prepare(`SELECT * FROM siswa WHERE nisn IN (${placeholders})`).all(...nisns));
    }
    return res.status(403).json({ error: 'Tidak diizinkan' });
  });

  router.get('/:nisn', (req, res) => {
    const user = req.session.user;
    if (!canAccessNisn(db, user, req.params.nisn)) {
      return res.status(403).json({ error: 'Tidak diizinkan mengakses data siswa ini' });
    }
    const row = db.prepare('SELECT * FROM siswa WHERE nisn = ?').get(req.params.nisn);
    if (!row) return res.status(404).json({ error: 'Siswa tidak ditemukan' });
    res.json(row);
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menambah siswa' });
    const b = req.body || {};
    db.prepare('INSERT INTO siswa (nisn, nama, gender, kelas, jurusan, no_hp, alamat, status) VALUES (?,?,?,?,?,?,?,?)')
      .run(b.nisn, b.nama, b.gender, b.kelas, b.jurusan, b.no_hp, b.alamat, b.status);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_siswa', deskripsi: `Menambah siswa ${b.nisn}` });
    res.status(201).json({ nisn: b.nisn });
  });

  router.put('/:nisn', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat mengubah siswa' });
    const b = req.body || {};
    db.prepare('UPDATE siswa SET nama=?, gender=?, kelas=?, jurusan=?, no_hp=?, alamat=?, status=? WHERE nisn=?')
      .run(b.nama, b.gender, b.kelas, b.jurusan, b.no_hp, b.alamat, b.status, req.params.nisn);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'update_siswa', deskripsi: `Mengubah siswa ${req.params.nisn}` });
    res.json({ nisn: req.params.nisn });
  });

  router.delete('/:nisn', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menghapus siswa' });
    db.prepare('DELETE FROM siswa WHERE nisn=?').run(req.params.nisn);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_siswa', deskripsi: `Menghapus siswa ${req.params.nisn}` });
    res.json({ nisn: req.params.nisn });
  });

  return router;
}

module.exports = { siswaRouter, canAccessNisn, childNisnsFor };
