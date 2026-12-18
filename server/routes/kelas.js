const express = require('express');
const { logActivity } = require('../lib/activity-log');

function kelasRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const user = req.session.user;
    if (!['admin', 'guru'].includes(user.role)) {
      return res.status(403).json({ error: 'Tidak diizinkan' });
    }
    res.json(db.prepare('SELECT * FROM kelas').all());
  });

  router.get('/:id', (req, res) => {
    const user = req.session.user;
    if (!['admin', 'guru'].includes(user.role)) {
      return res.status(403).json({ error: 'Tidak diizinkan' });
    }
    const row = db.prepare('SELECT * FROM kelas WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Kelas tidak ditemukan' });
    res.json(row);
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menambah kelas' });
    const b = req.body || {};
    db.prepare('INSERT INTO kelas (id, kode, nama, tingkat, jurusan, wali_kelas, jumlah_siswa, kapasitas, ruangan) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(b.id, b.kode, b.nama, b.tingkat, b.jurusan, b.wali_kelas, b.jumlah_siswa, b.kapasitas, b.ruangan);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_kelas', deskripsi: `Menambah kelas ${b.id}` });
    res.status(201).json({ id: b.id });
  });

  router.put('/:id', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat mengubah kelas' });
    const b = req.body || {};
    db.prepare('UPDATE kelas SET kode=?, nama=?, tingkat=?, jurusan=?, wali_kelas=?, jumlah_siswa=?, kapasitas=?, ruangan=? WHERE id=?')
      .run(b.kode, b.nama, b.tingkat, b.jurusan, b.wali_kelas, b.jumlah_siswa, b.kapasitas, b.ruangan, req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'update_kelas', deskripsi: `Mengubah kelas ${req.params.id}` });
    res.json({ id: req.params.id });
  });

  router.delete('/:id', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang dapat menghapus kelas' });
    db.prepare('DELETE FROM kelas WHERE id=?').run(req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_kelas', deskripsi: `Menghapus kelas ${req.params.id}` });
    res.json({ id: req.params.id });
  });

  return router;
}

module.exports = { kelasRouter };
