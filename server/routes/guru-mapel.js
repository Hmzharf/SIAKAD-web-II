const express = require('express');
const { logActivity } = require('../lib/activity-log');

function guruMapelRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const user = req.session.user;
    let guru_nip = req.query.guru_nip;
    if (user.role === 'guru') {
      guru_nip = user.nip;
    } else if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Tidak diizinkan' });
    }
    const rows = guru_nip
      ? db.prepare(`
          SELECT gm.*, m.nama AS mapel_nama, k.nama AS kelas_nama, g.nama AS guru_nama
          FROM guru_mapel gm
          JOIN mata_pelajaran m ON m.id = gm.id_mapel
          JOIN kelas k ON k.id = gm.id_kelas
          JOIN guru g ON g.nip = gm.guru_nip
          WHERE gm.guru_nip = ?
          ORDER BY gm.id
        `).all(guru_nip)
      : db.prepare(`
          SELECT gm.*, m.nama AS mapel_nama, k.nama AS kelas_nama, g.nama AS guru_nama
          FROM guru_mapel gm
          JOIN mata_pelajaran m ON m.id = gm.id_mapel
          JOIN kelas k ON k.id = gm.id_kelas
          JOIN guru g ON g.nip = gm.guru_nip
          ORDER BY gm.id
        `).all();
    res.json(rows);
  });

  router.post('/', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Tidak diizinkan' });
    const b = req.body || {};
    if (!b.guru_nip || !b.id_mapel || !b.id_kelas) {
      return res.status(400).json({ error: 'guru_nip, id_mapel, dan id_kelas wajib diisi' });
    }
    const info = db.prepare('INSERT INTO guru_mapel (guru_nip, id_mapel, id_kelas) VALUES (?,?,?)')
      .run(b.guru_nip, b.id_mapel, b.id_kelas);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'create_guru_mapel', deskripsi: `Menugaskan guru ${b.guru_nip} mengajar ${b.id_mapel} di kelas ${b.id_kelas}` });
    res.status(201).json({ id: info.lastInsertRowid });
  });

  router.delete('/:id', (req, res) => {
    const user = req.session.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Tidak diizinkan' });
    db.prepare('DELETE FROM guru_mapel WHERE id = ?').run(req.params.id);
    logActivity(db, { userId: user.id, username: user.username, aksi: 'delete_guru_mapel', deskripsi: `Menghapus penugasan #${req.params.id}` });
    res.json({ id: Number(req.params.id) });
  });

  return router;
}

module.exports = { guruMapelRouter };
