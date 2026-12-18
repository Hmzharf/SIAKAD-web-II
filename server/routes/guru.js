const express = require('express');
const { logActivity } = require('../lib/activity-log');

function guruRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(db.prepare('SELECT * FROM guru').all());
  });

  router.get('/:nip', (req, res) => {
    const row = db.prepare('SELECT * FROM guru WHERE nip = ?').get(req.params.nip);
    if (!row) return res.status(404).json({ error: 'Guru tidak ditemukan' });
    res.json(row);
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    const b = req.body || {};
    db.prepare('INSERT INTO guru (nip, nama, gender, mapel, no_hp, email, status, kepegawaian) VALUES (?,?,?,?,?,?,?,?)')
      .run(b.nip, b.nama, b.gender, b.mapel, b.no_hp, b.email, b.status, b.kepegawaian);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_guru', deskripsi: `Menambah guru ${b.nip}` });
    res.status(201).json({ nip: b.nip });
  });

  router.put('/:nip', (req, res) => {
    const user = req.session.user;
    const b = req.body || {};
    db.prepare('UPDATE guru SET nama=?, gender=?, mapel=?, no_hp=?, email=?, status=?, kepegawaian=? WHERE nip=?')
      .run(b.nama, b.gender, b.mapel, b.no_hp, b.email, b.status, b.kepegawaian, req.params.nip);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'update_guru', deskripsi: `Mengubah guru ${req.params.nip}` });
    res.json({ nip: req.params.nip });
  });

  router.delete('/:nip', (req, res) => {
    const user = req.session.user;
    db.prepare('DELETE FROM guru WHERE nip=?').run(req.params.nip);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_guru', deskripsi: `Menghapus guru ${req.params.nip}` });
    res.json({ nip: req.params.nip });
  });

  return router;
}

module.exports = { guruRouter };
