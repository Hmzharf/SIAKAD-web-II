const { DatabaseSync } = require('node:sqlite');

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','guru','siswa','orangtua')),
      nip TEXT, nisn TEXT, nama TEXT,
      status_aktif TEXT NOT NULL DEFAULT 'Aktif'
    );
    CREATE TABLE IF NOT EXISTS siswa (
      nisn TEXT PRIMARY KEY, nama TEXT, gender TEXT, kelas TEXT, jurusan TEXT,
      no_hp TEXT, alamat TEXT, status TEXT
    );
    CREATE TABLE IF NOT EXISTS guru (
      nip TEXT PRIMARY KEY, nama TEXT, gender TEXT, mapel TEXT,
      no_hp TEXT, email TEXT, status TEXT, kepegawaian TEXT
    );
    CREATE TABLE IF NOT EXISTS kelas (
      id TEXT PRIMARY KEY, kode TEXT, nama TEXT, tingkat TEXT, jurusan TEXT,
      wali_kelas TEXT, jumlah_siswa INTEGER, kapasitas INTEGER, ruangan TEXT
    );
    CREATE TABLE IF NOT EXISTS mata_pelajaran (
      id TEXT PRIMARY KEY, nama TEXT, kkm INTEGER, sks_jam INTEGER
    );
    CREATE TABLE IF NOT EXISTS nilai (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nisn TEXT NOT NULL, id_mapel TEXT NOT NULL,
      nilai_tugas REAL, nilai_uts REAL, nilai_uas REAL, nilai_akhir REAL, predikat TEXT
    );
    CREATE TABLE IF NOT EXISTS presensi (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nisn TEXT NOT NULL,
      tanggal TEXT NOT NULL, status TEXT CHECK(status IN ('Hadir','Sakit','Izin','Alpa'))
    );
    CREATE TABLE IF NOT EXISTS wali_siswa (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, nisn TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS log_aktivitas (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, username TEXT,
      aksi TEXT NOT NULL, deskripsi TEXT, waktu TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS verifikasi_rapor (
      token TEXT PRIMARY KEY, nisn TEXT NOT NULL, semester TEXT, tahun_ajaran TEXT,
      dibuat_oleh TEXT, waktu TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS guru_mapel (
      id INTEGER PRIMARY KEY AUTOINCREMENT, guru_nip TEXT NOT NULL,
      id_mapel TEXT NOT NULL, id_kelas TEXT NOT NULL
    );
  `);
  migrateColumns(db);
}

function migrateColumns(db) {
  const kelasCols = db.prepare("PRAGMA table_info(kelas)").all().map((c) => c.name);
  if (!kelasCols.includes('wali_kelas_nip')) {
    db.exec('ALTER TABLE kelas ADD COLUMN wali_kelas_nip TEXT');
  }
}

function openDatabase(dbPath) {
  const db = new DatabaseSync(dbPath);
  initSchema(db);
  return db;
}

module.exports = { openDatabase, initSchema };
