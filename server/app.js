const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { authRouter } = require('./routes/auth');
const { siswaRouter } = require('./routes/siswa');
const { requireAuth, requireRole } = require('./middleware/rbac');
const { guruRouter } = require('./routes/guru');
const { kelasRouter } = require('./routes/kelas');
const { nilaiRouter } = require('./routes/nilai');
const { presensiRouter } = require('./routes/presensi');
const { ortuRouter } = require('./routes/ortu');
const { logsRouter } = require('./routes/logs');
const { verifikasiRouter, verifikasiPublicHandler } = require('./routes/verifikasi');
const { usersRouter } = require('./routes/users');
const { guruMapelRouter } = require('./routes/guru-mapel');

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use(session({
    secret: 'siakad-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
  }));

  app.use('/api/auth', authRouter(db));
  app.use('/api/siswa', requireAuth, siswaRouter(db));
  app.use('/api/guru', requireAuth, requireRole('admin'), guruRouter(db));
  app.use('/api/kelas', requireAuth, kelasRouter(db));
  app.use('/api/nilai', requireAuth, nilaiRouter(db));
  app.use('/api/presensi', requireAuth, presensiRouter(db));
  app.use('/api/ortu', requireAuth, requireRole('orangtua'), ortuRouter(db));
  app.get('/api/verifikasi/:token', verifikasiPublicHandler(db));
  app.use('/api/logs', requireAuth, requireRole('admin'), logsRouter(db));
  app.use('/api/users', requireAuth, requireRole('admin'), usersRouter(db));
  app.use('/api/guru-mapel', requireAuth, guruMapelRouter(db));
  app.use('/api/laporan', requireAuth, verifikasiRouter(db));

  app.use(express.static(path.join(__dirname, '..')));

  return app;
}

module.exports = { createApp };
