function logActivity(db, { userId, username, aksi, deskripsi }) {
  db.prepare(
    'INSERT INTO log_aktivitas (user_id, username, aksi, deskripsi, waktu) VALUES (?,?,?,?,?)'
  ).run(userId ?? null, username ?? null, aksi, deskripsi ?? null, new Date().toISOString());
}

module.exports = { logActivity };
