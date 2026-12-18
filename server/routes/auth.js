const express = require('express');
const { verifyPassword } = require('../auth-utils');
const { logActivity } = require('../lib/activity-log');

function authRouter(db) {
  const router = express.Router();

  router.post('/login', (req, res) => {
    const { username, password } = req.body || {};
    const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username || '');
    if (!row || !verifyPassword(password || '', row.password_hash)) {
      return res.status(401).json({ error: 'Username atau password salah' });
    }
    const user = {
      id: row.id,
      username: row.username,
      role: row.role,
      nip: row.nip,
      nisn: row.nisn,
      nama: row.nama
    };
    req.session.user = user;
    logActivity(db, { userId: user.id, username: user.username, aksi: 'login', deskripsi: `Login sebagai ${user.role}` });
    res.json({ user });
  });

  router.post('/logout', (req, res) => {
    const user = req.session.user;
    if (user) {
      logActivity(db, { userId: user.id, username: user.username, aksi: 'logout', deskripsi: `Logout dari sesi ${user.role}` });
    }
    req.session.destroy(() => {
      res.json({});
    });
  });

  router.get('/me', (req, res) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Belum login' });
    }
    res.json({ user: req.session.user });
  });

  return router;
}

module.exports = { authRouter };
