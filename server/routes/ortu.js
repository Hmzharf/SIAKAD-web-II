const express = require('express');
const { childNisnsFor, canAccessNisn } = require('./siswa');

function ortuRouter(db) {
  const router = express.Router();

  router.get('/anak', (req, res) => {
    const user = req.session.user;
    const nisns = childNisnsFor(db, user.id);
    if (nisns.length === 0) return res.json([]);
    const placeholders = nisns.map(() => '?').join(',');
    const rows = db.prepare(`SELECT nisn, nama, kelas FROM siswa WHERE nisn IN (${placeholders})`).all(...nisns);
    res.json(rows);
  });

  router.get('/anak/:nisn/rapor', (req, res) => {
    const user = req.session.user;
    if (!canAccessNisn(db, user, req.params.nisn)) return res.status(403).json({ error: 'Bukan anak Anda' });
    res.json(db.prepare('SELECT * FROM nilai WHERE nisn = ?').all(req.params.nisn));
  });

  router.get('/anak/:nisn/presensi', (req, res) => {
    const user = req.session.user;
    if (!canAccessNisn(db, user, req.params.nisn)) return res.status(403).json({ error: 'Bukan anak Anda' });
    res.json(db.prepare('SELECT * FROM presensi WHERE nisn = ?').all(req.params.nisn));
  });

  return router;
}

module.exports = { ortuRouter };
