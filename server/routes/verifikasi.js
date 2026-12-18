const express = require('express');
const crypto = require('node:crypto');
const { canAccessNisn } = require('./siswa');

function verifikasiRouter(db) {
  const router = express.Router();

  router.post('/:nisn/verifikasi', (req, res) => {
    const user = req.session.user;
    if (user.role === 'orangtua') return res.status(403).json({ error: 'Tidak diizinkan mencetak rapor' });
    if (!canAccessNisn(db, user, req.params.nisn)) return res.status(403).json({ error: 'Tidak diizinkan' });
    const { semester, tahunAjaran } = req.body || {};
    const token = crypto.randomBytes(16).toString('hex');
    db.prepare('INSERT INTO verifikasi_rapor (token, nisn, semester, tahun_ajaran, dibuat_oleh, waktu) VALUES (?,?,?,?,?,?)')
      .run(token, req.params.nisn, semester || null, tahunAjaran || null, user.username, new Date().toISOString());
    res.json({ token });
  });

  return router;
}

function verifikasiPublicHandler(db) {
  return (req, res) => {
    const row = db.prepare(`
      SELECT v.semester, v.tahun_ajaran as tahunAjaran, s.nama, s.kelas
      FROM verifikasi_rapor v
      JOIN siswa s ON s.nisn = v.nisn
      WHERE v.token = ?
    `).get(req.params.token);
    if (!row) return res.json({ valid: false });
    res.json({ valid: true, nama: row.nama, kelas: row.kelas, semester: row.semester, tahunAjaran: row.tahunAjaran });
  };
}

module.exports = { verifikasiRouter, verifikasiPublicHandler };
