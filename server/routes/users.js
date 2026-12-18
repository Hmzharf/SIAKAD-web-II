const express = require('express');
const { hashPassword } = require('../auth-utils');
const { logActivity } = require('../lib/activity-log');

function usersRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT id, username, role, nip, nisn, nama, status_aktif FROM users ORDER BY id').all();
    const children = db.prepare(`
      SELECT ws.user_id, s.nisn, s.nama FROM wali_siswa ws
      JOIN siswa s ON s.nisn = ws.nisn
    `).all();
    const childrenByUser = {};
    for (const c of children) {
      (childrenByUser[c.user_id] = childrenByUser[c.user_id] || []).push({ nisn: c.nisn, nama: c.nama });
    }
    res.json(rows.map((r) => ({ ...r, anak: childrenByUser[r.id] || [] })));
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    const b = req.body || {};
    if (!b.username || !b.password || !b.role) {
      return res.status(400).json({ error: 'username, password, dan role wajib diisi' });
    }
    if (!['admin', 'guru', 'siswa', 'orangtua'].includes(b.role)) {
      return res.status(400).json({ error: 'Role tidak valid' });
    }
    const passwordHash = hashPassword(b.password);
    let info;
    try {
      info = db.prepare(
        'INSERT INTO users (username, password_hash, role, nip, nisn, nama, status_aktif) VALUES (?,?,?,?,?,?,?)'
      ).run(b.username, passwordHash, b.role, b.nip || null, b.nisn || null, b.nama || null, 'Aktif');
    } catch (e) {
      if (String(e.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'Username sudah dipakai' });
      }
      throw e;
    }
    const newId = info.lastInsertRowid;
    if (b.role === 'orangtua' && Array.isArray(b.anakNisn)) {
      for (const nisn of b.anakNisn) {
        db.prepare('INSERT INTO wali_siswa (user_id, nisn) VALUES (?,?)').run(newId, nisn);
      }
    }
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_user', deskripsi: `Membuat akun ${b.username} (${b.role})` });
    res.status(201).json({ id: newId });
  });

  router.put('/:id', (req, res) => {
    const user = req.session.user;
    const b = req.body || {};
    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!target) return res.status(404).json({ error: 'Akun tidak ditemukan' });

    if (b.password) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(b.password), req.params.id);
    }
    if (b.status_aktif) {
      db.prepare('UPDATE users SET status_aktif = ? WHERE id = ?').run(b.status_aktif, req.params.id);
    }
    if (b.nama) {
      db.prepare('UPDATE users SET nama = ? WHERE id = ?').run(b.nama, req.params.id);
    }
    if (target.role === 'orangtua' && Array.isArray(b.anakNisn)) {
      db.prepare('DELETE FROM wali_siswa WHERE user_id = ?').run(req.params.id);
      for (const nisn of b.anakNisn) {
        db.prepare('INSERT INTO wali_siswa (user_id, nisn) VALUES (?,?)').run(req.params.id, nisn);
      }
    }
    logActivity(db, { userId: user.id, username: user.username, aksi: 'update_user', deskripsi: `Mengubah akun ${target.username}` });
    res.json({ id: Number(req.params.id) });
  });

  return router;
}

module.exports = { usersRouter };
