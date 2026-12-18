const { hashPassword } = require('./auth-utils');

const DEFAULT_STUDENTS = [
  { id: "STD-001", nisn: "0051234501", nama: "Muhammad Fadhil Pratama", gender: "L", kelas: "XII RPL 1", jurusan: "Rekayasa Perangkat Lunak", no_hp: "081234567890", alamat: "Jl. Merdeka No. 45, Bandung", status: "Aktif" },
  { id: "STD-002", nisn: "0051234502", nama: "Adinda Putri Maharani", gender: "P", kelas: "XII RPL 1", jurusan: "Rekayasa Perangkat Lunak", no_hp: "081398765432", alamat: "Jl. Dago Atas No. 12, Bandung", status: "Aktif" },
  { id: "STD-003", nisn: "0061234503", nama: "Rian Hidayat Santoso", gender: "L", kelas: "XI TKJ 2", jurusan: "Teknik Komputer & Jaringan", no_hp: "085678912345", alamat: "Jl. Cihampelas No. 88, Bandung", status: "Aktif" },
  { id: "STD-004", nisn: "0061234504", nama: "Siti Nurhaliza Zahra", gender: "P", kelas: "XI TKJ 2", jurusan: "Teknik Komputer & Jaringan", no_hp: "082145678901", alamat: "Jl. Buah Batu No. 104, Bandung", status: "Aktif" },
  { id: "STD-005", nisn: "0071234505", nama: "Bagas Arya Permana", gender: "L", kelas: "X MM 1", jurusan: "Multimedia / DKV", no_hp: "087812345678", alamat: "Jl. Setiabudhi No. 20, Bandung", status: "Aktif" },
  { id: "STD-006", nisn: "0071234506", nama: "Clarissa Aurelia", gender: "P", kelas: "X MM 1", jurusan: "Multimedia / DKV", no_hp: "081987654321", alamat: "Jl. Riau No. 15, Bandung", status: "Nonaktif" }
];

const DEFAULT_TEACHERS = [
  { id: "TCH-001", nip: "198503152010011002", nama: "Drs. Bambang Sudarsono, M.Kom", gender: "L", mapel: "Pemrograman Web & Perangkat Bergerak", no_hp: "081223344556", email: "bambang.sudarsono@smkunggul.sch.id", status: "PNS", kepegawaian: "Aktif" },
  { id: "TCH-002", nip: "199008222015022004", nama: "Siti Rahmawati, S.Pd., M.T.", gender: "P", mapel: "Basis Data & Cloud Computing", no_hp: "081334455667", email: "siti.rahmawati@smkunggul.sch.id", status: "PNS", kepegawaian: "Aktif" },
  { id: "TCH-003", nip: "198811042014031001", nama: "Ahmad Fauzi, S.T.", gender: "L", mapel: "Administrasi Infrastruktur Jaringan (AIJ)", no_hp: "085645566778", email: "ahmad.fauzi@smkunggul.sch.id", status: "PPPK", kepegawaian: "Aktif" },
  { id: "TCH-004", nip: "199304192019012003", nama: "Nurul Hidayati, M.Pd.", gender: "P", mapel: "Bahasa Inggris Komunikasi Bisnis", no_hp: "082156677889", email: "nurul.hidayati@smkunggul.sch.id", status: "PPPK", kepegawaian: "Aktif" },
  { id: "TCH-005", nip: "198201202008011005", nama: "Ir. Hendra Gunawan, M.T.", gender: "L", mapel: "Pemrograman Berorientasi Objek (PBO)", no_hp: "087867788990", email: "hendra.gunawan@smkunggul.sch.id", status: "PNS", kepegawaian: "Aktif" },
  { id: "TCH-006", nip: "199507122021022005", nama: "Dewi Anggraini, S.Sn.", gender: "P", mapel: "Desain Grafis Percetakan & Animasi 2D", no_hp: "081978899001", email: "dewi.anggraini@smkunggul.sch.id", status: "Honorer", kepegawaian: "Aktif" }
];

const DEFAULT_CLASSES = [
  { id: "KLS-001", kode: "XII-RPL-1", nama: "XII RPL 1", tingkat: "XII", jurusan: "Rekayasa Perangkat Lunak", waliKelas: "Drs. Bambang Sudarsono, M.Kom", jumlahSiswa: 36, kapasitas: 36, ruangan: "Lab RPL 1 (Gd. B Lt. 2)" },
  { id: "KLS-002", kode: "XII-RPL-2", nama: "XII RPL 2", tingkat: "XII", jurusan: "Rekayasa Perangkat Lunak", waliKelas: "Ir. Hendra Gunawan, M.T.", jumlahSiswa: 35, kapasitas: 36, ruangan: "Lab RPL 2 (Gd. B Lt. 2)" },
  { id: "KLS-003", kode: "XI-TKJ-1", nama: "XI TKJ 1", tingkat: "XI", jurusan: "Teknik Komputer & Jaringan", waliKelas: "Ahmad Fauzi, S.T.", jumlahSiswa: 34, kapasitas: 36, ruangan: "Lab Jaringan (Gd. C Lt. 1)" },
  { id: "KLS-004", kode: "XI-TKJ-2", nama: "XI TKJ 2", tingkat: "XI", jurusan: "Teknik Komputer & Jaringan", waliKelas: "Siti Rahmawati, S.Pd., M.T.", jumlahSiswa: 36, kapasitas: 36, ruangan: "Lab Server (Gd. C Lt. 2)" },
  { id: "KLS-005", kode: "X-MM-1", nama: "X MM 1", tingkat: "X", jurusan: "Multimedia / DKV", waliKelas: "Dewi Anggraini, S.Sn.", jumlahSiswa: 35, kapasitas: 36, ruangan: "Studio Multimedia (Gd. D Lt. 1)" },
  { id: "KLS-006", kode: "X-RPL-1", nama: "X RPL 1", tingkat: "X", jurusan: "Rekayasa Perangkat Lunak", waliKelas: "Nurul Hidayati, M.Pd.", jumlahSiswa: 36, kapasitas: 36, ruangan: "Ruang Teori 102 (Gd. A Lt. 1)" }
];

const MATA_PELAJARAN = [
  { id: "MPL-001", nama: "Pemrograman Web", kkm: 75, sks_jam: 6 },
  { id: "MPL-002", nama: "Basis Data", kkm: 75, sks_jam: 4 },
  { id: "MPL-003", nama: "Pemrograman Berorientasi Objek", kkm: 75, sks_jam: 4 },
  { id: "MPL-004", nama: "Bahasa Inggris", kkm: 75, sks_jam: 2 }
];

function predikatFor(nilaiAkhir) {
  if (nilaiAkhir >= 90) return 'A';
  if (nilaiAkhir >= 80) return 'B';
  if (nilaiAkhir >= 75) return 'C';
  return 'D';
}

function isoDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function seedIfEmpty(db) {
  const userCount = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (userCount > 0) return;

  const insertSiswa = db.prepare('INSERT INTO siswa (nisn, nama, gender, kelas, jurusan, no_hp, alamat, status) VALUES (?,?,?,?,?,?,?,?)');
  for (const s of DEFAULT_STUDENTS) {
    insertSiswa.run(s.nisn, s.nama, s.gender, s.kelas, s.jurusan, s.no_hp, s.alamat, s.status);
  }

  const insertGuru = db.prepare('INSERT INTO guru (nip, nama, gender, mapel, no_hp, email, status, kepegawaian) VALUES (?,?,?,?,?,?,?,?)');
  for (const g of DEFAULT_TEACHERS) {
    insertGuru.run(g.nip, g.nama, g.gender, g.mapel, g.no_hp, g.email, g.status, g.kepegawaian);
  }

  const insertKelas = db.prepare('INSERT INTO kelas (id, kode, nama, tingkat, jurusan, wali_kelas, jumlah_siswa, kapasitas, ruangan, wali_kelas_nip) VALUES (?,?,?,?,?,?,?,?,?,?)');
  for (const k of DEFAULT_CLASSES) {
    const waliGuru = DEFAULT_TEACHERS.find((g) => g.nama === k.waliKelas);
    insertKelas.run(k.id, k.kode, k.nama, k.tingkat, k.jurusan, k.waliKelas, k.jumlahSiswa, k.kapasitas, k.ruangan, waliGuru ? waliGuru.nip : null);
  }

  const insertMapel = db.prepare('INSERT INTO mata_pelajaran (id, nama, kkm, sks_jam) VALUES (?,?,?,?)');
  for (const m of MATA_PELAJARAN) {
    insertMapel.run(m.id, m.nama, m.kkm, m.sks_jam);
  }

  const insertNilai = db.prepare('INSERT INTO nilai (nisn, id_mapel, nilai_tugas, nilai_uts, nilai_uas, nilai_akhir, predikat) VALUES (?,?,?,?,?,?,?)');
  for (const s of DEFAULT_STUDENTS) {
    for (const m of MATA_PELAJARAN) {
      let tugas = 85, uts = 82, uas = 88;
      if (s.id === 'STD-003' && m.id === 'MPL-004') {
        // Force one below-KKM nilai_akhir for the Early Warning demo case.
        tugas = 65; uts = 60; uas = 62;
      }
      const nilaiAkhir = Math.round(tugas * 0.3 + uts * 0.3 + uas * 0.4);
      insertNilai.run(s.nisn, m.id, tugas, uts, uas, nilaiAkhir, predikatFor(nilaiAkhir));
    }
  }

  const insertPresensi = db.prepare('INSERT INTO presensi (nisn, tanggal, status) VALUES (?,?,?)');
  for (const s of DEFAULT_STUDENTS) {
    for (let d = 0; d < 20; d++) {
      let status = 'Hadir';
      if (s.id === 'STD-003' && (d === 2 || d === 7 || d === 14)) {
        // Three Alpa within the last 30 days for the Early Warning demo case.
        status = 'Alpa';
      }
      insertPresensi.run(s.nisn, isoDaysAgo(d), status);
    }
  }

  const insertUser = db.prepare('INSERT INTO users (username, password_hash, role, nip, nisn, nama, status_aktif) VALUES (?,?,?,?,?,?,?)');
  insertUser.run('admin', hashPassword('password123'), 'admin', null, null, 'Administrator', 'Aktif');
  insertUser.run(DEFAULT_TEACHERS[0].nip, hashPassword('guru123'), 'guru', DEFAULT_TEACHERS[0].nip, null, DEFAULT_TEACHERS[0].nama, 'Aktif');
  insertUser.run(DEFAULT_STUDENTS[0].nisn, hashPassword('siswa123'), 'siswa', null, DEFAULT_STUDENTS[0].nisn, DEFAULT_STUDENTS[0].nama, 'Aktif');
  const ortuResult = insertUser.run('orangtua1', hashPassword('ortu123'), 'orangtua', null, null, 'Orang Tua Demo', 'Aktif');
  const ortuUserId = Number(ortuResult.lastInsertRowid);

  const insertWali = db.prepare('INSERT INTO wali_siswa (user_id, nisn) VALUES (?,?)');
  insertWali.run(ortuUserId, DEFAULT_STUDENTS[0].nisn);
  insertWali.run(ortuUserId, DEFAULT_STUDENTS[1].nisn);

  // Setiap guru yang mapelnya cocok dengan salah satu MATA_PELAJARAN diberi
  // penugasan mengajar di semua kelas (skema data demo ini menilai semua
  // siswa di semua mapel, jadi penugasan mengikuti pola yang sama).
  const GURU_MAPEL_MAP = {
    '198503152010011002': 'MPL-001', // Bambang -> Pemrograman Web
    '199008222015022004': 'MPL-002', // Siti Rahmawati -> Basis Data
    '198201202008011005': 'MPL-003', // Hendra Gunawan -> PBO
    '199304192019012003': 'MPL-004', // Nurul Hidayati -> Bahasa Inggris
  };
  const insertGuruMapel = db.prepare('INSERT INTO guru_mapel (guru_nip, id_mapel, id_kelas) VALUES (?,?,?)');
  for (const [guruNip, idMapel] of Object.entries(GURU_MAPEL_MAP)) {
    for (const k of DEFAULT_CLASSES) {
      insertGuruMapel.run(guruNip, idMapel, k.id);
    }
  }
}

module.exports = { seedIfEmpty, DEFAULT_STUDENTS, DEFAULT_TEACHERS, DEFAULT_CLASSES, MATA_PELAJARAN };
