# SIAKAD SMK — Sistem Informasi Akademik Sekolah

> **Tugas: Project-Based Learning**
> **Mata Kuliah:** Pemrograman Web 2 (Client-Side Programming)
> **Topik:** No. 3 — Sistem Informasi Akademik Sekolah (SIAKAD)
> **Tema Visual:** Flat Dark UI (minim gradien, warna solid)

---

## 🌟 Gambaran Proyek

SIAKAD SMK adalah sistem informasi akademik sekolah **full-stack**: front-end HTML5/CSS3/Vanilla JavaScript yang terhubung ke **backend Node.js + Express**, dengan **database SQLite** (modul bawaan Node.js `node:sqlite`, tanpa dependensi native tambahan).

Aplikasi mendukung **4 role** dengan hak akses berbeda, diautentikasi lewat sesi (cookie) dan password yang di-hash (`scrypt`):

| Role | Akun Demo | Akses |
|---|---|---|
| **Admin** | `admin` / `password123` | Akses penuh: CRUD siswa/guru/kelas, manajemen akun, penugasan mengajar, log aktivitas. |
| **Guru** | `198503152010011002` / `guru123` | Lihat data siswa & kelas, input/edit nilai — hanya untuk mata pelajaran yang diampu. |
| **Siswa** | `0051234501` / `siswa123` | Lihat rapor & nilai milik sendiri. |
| **Orang Tua** | `orangtua1` / `ortu123` | Lihat rapor, presensi, dan early warning anak-anaknya sendiri (bisa lebih dari satu anak). |

Navigasi antar halaman memakai **AJAX (tanpa reload penuh)** — klik menu sidebar hanya menukar konten halaman, sidebar & sesi login tidak ikut reload. Tabel data otomatis berubah jadi tampilan kartu di layar mobile (tanpa perlu geser layar ke samping).

---

## 🧩 Fitur Pembeda

- **Early Warning System** — siswa otomatis ditandai "Perlu Perhatian" di dashboard Admin/Guru dan Portal Orang Tua jika nilai di bawah KKM atau alpa ≥3x dalam 30 hari.
- **Penugasan Mengajar (Guru ↔ Mata Pelajaran)** — admin mengatur mata pelajaran & kelas yang diampu tiap guru; guru hanya bisa menilai siswa untuk mapel yang diampunya (ditegakkan di backend, bukan hanya di tampilan).
- **Manajemen Akun** — admin membuat/menonaktifkan akun untuk semua role, termasuk menghubungkan akun orang tua ke satu/lebih akun siswa (anak).
- **Log Aktivitas** — audit trail login/logout dan semua perubahan data, khusus Admin (`pages/log-aktivitas.html`).
- **Verifikasi Rapor via QR Code** — setiap cetak rapor membuat token verifikasi unik; siapa pun bisa memindai QR dan membuka `verify.html?token=...` **tanpa login** untuk memastikan rapor asli.

---

## 🗂️ Struktur Folder Proyek

```
SIAKAD-web-II/
├── server/                      <-- Backend Node.js + Express + SQLite
│   ├── server.js                <-- Entry point (app.listen)
│   ├── app.js                   <-- Setup Express app & mounting semua route
│   ├── db.js                    <-- Koneksi SQLite & skema tabel (+ migrasi kolom)
│   ├── seed.js                  <-- Seed data demo (siswa, guru, kelas, nilai, user, dll)
│   ├── auth-utils.js            <-- Hash & verifikasi password (scrypt)
│   ├── lib/
│   │   ├── activity-log.js      <-- Helper pencatatan log aktivitas
│   │   └── early-warning.js     <-- Logika deteksi siswa perlu perhatian
│   ├── middleware/
│   │   └── rbac.js              <-- Middleware requireAuth & requireRole
│   ├── routes/                  <-- Satu file per resource REST API
│   │   ├── auth.js  siswa.js  guru.js  kelas.js  nilai.js
│   │   ├── presensi.js  logs.js  users.js  guru-mapel.js
│   │   ├── ortu.js  verifikasi.js
│   └── data/
│       └── siakad.db            <-- Database SQLite (dibuat otomatis, tidak di-commit)
│
├── tests/                       <-- Test backend (node:test + supertest)
│   ├── auth.test.js  rbac.test.js  siswa.test.js  guru.test.js  kelas.test.js
│   ├── presensi.test.js  logs.test.js  users.test.js  guru-mapel.test.js
│   ├── ortu.test.js  verifikasi.test.js  nilai-early-warning.test.js  db-seed.test.js
│   └── helpers/make-test-app.js
│
├── assets/
│   ├── css/style.css            <-- Styling flat dark theme, responsive (mobile card table)
│   ├── js/
│   │   ├── api.js                <-- Helper fetch ke REST API backend
│   │   ├── main.js                <-- Guard akses per role, sidebar, AJAX navigation
│   │   ├── dashboard.js  data-master.js  data-guru.js  data-kelas.js
│   │   ├── data-user.js  pengampu.js  laporan.js  log-aktivitas.js  portal-ortu.js
│   │   └── form-validation.js    <-- Validasi form interaktif realtime
│   └── img/
│
├── pages/
│   ├── dashboard.html            <-- Statistik ringkas, grafik, early warning (Admin/Guru)
│   ├── data-master.html          <-- Master data siswa
│   ├── data-guru.html            <-- Master data guru (Admin)
│   ├── data-kelas.html           <-- Master data kelas/rombel
│   ├── data-user.html            <-- Manajemen akun semua role (Admin)
│   ├── pengampu.html             <-- Penugasan mengajar guru ↔ mata pelajaran (Admin)
│   ├── log-aktivitas.html        <-- Audit trail (Admin)
│   ├── laporan.html              <-- Rapor & nilai (Admin/Guru/Siswa)
│   ├── portal-ortu.html          <-- Portal Orang Tua (rapor, presensi, early warning anak)
│   ├── form.html / form-guru.html / form-kelas.html  <-- Form tambah/edit data (Admin)
│   └── layout.html               <-- Template layout dasar (referensi, tidak dipakai langsung)
│
├── index.html                    <-- Halaman Login (akun demo tiap role)
├── verify.html                   <-- Verifikasi keaslian rapor via QR (publik, tanpa login)
├── docs/BACKEND.md               <-- Dokumentasi arsitektur backend
└── README.md
```

---

## 💻 Cara Menjalankan di Komputer Lokal

1. Pastikan **Node.js v22+** terpasang (memakai modul bawaan `node:sqlite`, tanpa native addon).
2. Install dependensi:
   ```bash
   npm install
   ```
3. Jalankan server:
   ```bash
   npm start
   ```
   Database SQLite (`server/data/siakad.db`) otomatis dibuat & diisi data demo saat pertama kali dijalankan.
4. Buka `http://localhost:3000` di browser dan login dengan salah satu akun demo di atas.
5. Jalankan test suite backend:
   ```bash
   npm test
   ```

---

## 🌐 Deployment

Proyek ini berjalan sebagai proses Node.js tunggal (`server/server.js`) yang melayani REST API (`/api/...`) sekaligus seluruh file statis front-end. Cocok dijalankan di belakang reverse proxy (nginx/Caddy) dengan HTTPS, atau langsung di-deploy ke platform hosting Node.js apa pun — cukup jalankan `npm install && npm start` dan arahkan domain ke port yang dipakai (`PORT`, default `3000`).
