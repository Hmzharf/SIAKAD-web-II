# Dokumentasi Backend SIAKAD

Dokumen ini menjelaskan backend Node.js + SQLite yang menggantikan versi
lama yang murni berbasis `localStorage`. Lihat juga
[docs/perancangan.md](perancangan.md) untuk identitas visual/desain, dan
[docs/superpowers/plans/2026-12-17-backend-sqlite-rbac.md](superpowers/plans/2026-12-17-backend-sqlite-rbac.md)
untuk rencana implementasi lengkap (21 task) yang jadi dasar kode ini.

## Arsitektur

- **Server:** Node.js (v22) + Express 4, session berbasis cookie
  (`express-session`).
- **Database:** `node:sqlite` (`DatabaseSync` bawaan Node, experimental),
  disimpan sebagai file di `server/data/siakad.db`. Dipilih supaya tidak
  perlu kompilasi native module (alternatif seperti `better-sqlite3`
  butuh build tools di Windows).
- **Hash password:** `node:crypto` `scryptSync`, format `salt:hashHex`.
  Parameter cost diturunkan (`N: 2048, r: 8, p: 1`) khusus untuk kebutuhan
  proyek/tugas ini — **bukan setting untuk produksi sungguhan**.
- **Testing:** `node --test` (test runner bawaan Node) + `supertest`,
  semua test memakai database `:memory:` supaya cepat dan terisolasi.

## Struktur folder

```
server/
  server.js          # entry point: buka db, seed, buat app, listen
  app.js             # susunan Express app + semua route + middleware
  db.js              # skema tabel SQLite
  seed.js            # data awal/demo (idempotent)
  auth-utils.js       # hash & verifikasi password
  middleware/rbac.js # requireAuth (401), requireRole (403)
  lib/
    activity-log.js   # pencatatan log_aktivitas
    early-warning.js  # logika deteksi siswa perlu perhatian
  routes/
    auth.js siswa.js guru.js kelas.js nilai.js presensi.js
    ortu.js logs.js verifikasi.js
tests/               # test backend (node --test)
assets/js/           # frontend: api.js (fetch wrapper) + *.js per halaman
pages/*.html         # halaman admin/guru/siswa/orangtua
verify.html          # halaman publik verifikasi rapor (tanpa login)
```

## Role & Hak Akses

4 role: **admin**, **guru**, **siswa**, **orangtua**. Dicek dua lapis:
di server (middleware `requireAuth`/`requireRole`) dan di client
(`assets/js/main.js` — `guardPageAccess()` menyembunyikan menu & redirect
halaman yang tidak boleh diakses role tsb).

| Resource | admin | guru | siswa | orangtua |
|---|---|---|---|---|
| Data siswa | CRUD penuh | lihat semua | lihat diri sendiri | lihat anak sendiri |
| Data guru | CRUD penuh | - | - | - |
| Data kelas | CRUD penuh | lihat saja | - | - |
| Nilai | CRUD | CRUD (via modal "Edit Nilai") | lihat diri sendiri | lihat anak |
| Presensi | CRUD | CRUD | lihat diri sendiri | lihat anak |
| Early warning | lihat semua | lihat semua | 403 (tidak boleh) | lihat anak sendiri |
| Log aktivitas | lihat semua | - | - | - |
| Verifikasi rapor (generate token) | siapa saja | siapa saja | diri sendiri saja | 403 |
| Verifikasi rapor (cek token, publik) | tanpa login, siapa saja |

## Endpoint API

Semua endpoint berawalan `/api`, berformat JSON, autentikasi via session
cookie (`credentials: same-origin` di `assets/js/api.js`).

- `POST /api/auth/login` — `{username, password}` → set session
- `POST /api/auth/logout`
- `GET /api/auth/me` — info user yang sedang login
- `GET|POST /api/siswa`, `GET|PUT|DELETE /api/siswa/:nisn`
- `GET|POST /api/guru`, `GET|PUT|DELETE /api/guru/:nip` (admin only)
- `GET|POST /api/kelas`, `GET|PUT|DELETE /api/kelas/:id`
- `GET /api/nilai/mata-pelajaran`
- `GET /api/nilai/early-warning` — daftar siswa yang perlu perhatian
- `GET|POST /api/nilai`, `PUT|DELETE /api/nilai/:id`
- `GET|POST /api/presensi`, `DELETE /api/presensi/:id`
- `GET /api/ortu/anak`, `GET /api/ortu/anak/:nisn/rapor`,
  `GET /api/ortu/anak/:nisn/presensi` (role orangtua)
- `GET /api/logs` — 200 log terbaru (admin only)
- `POST /api/laporan/:nisn/verifikasi` — generate token QR rapor
- `GET /api/verifikasi/:token` — cek validitas token (**publik, tanpa login**)

## Fitur Pembeda (tidak umum di SIAKAD sekolah biasa)

1. **Early Warning System** — dihitung on-the-fly (tidak disimpan), siswa
   ditandai jika ada `nilai_akhir < kkm` mapel manapun, atau presensi
   `Alpa` ≥ 3 kali dalam 30 hari terakhir.
2. **Log Aktivitas** — setiap login/logout dan setiap create/update/delete
   data (siswa, guru, kelas, nilai, presensi) tercatat di tabel
   `log_aktivitas`, bisa dilihat admin di halaman `log-aktivitas.html`.
3. **Portal Orang Tua** — akun orangtua terhubung ke satu atau lebih siswa
   lewat tabel `wali_siswa` (many-to-many), bisa lihat nilai/presensi/
   early warning anaknya.
4. **Verifikasi Rapor via QR Code** — tiap kali rapor dicetak, dibuat token
   acak (`crypto.randomBytes(16)`) disimpan di `verifikasi_rapor`, lalu
   QR code (library `qrcode` dari CDN) mengarah ke
   `verify.html?token=...` yang bisa dicek siapa saja tanpa login — untuk
   membuktikan keaslian rapor cetak.

## Akun Demo (hasil seed)

| Role | Username/NISN/NIP | Password |
|---|---|---|
| Admin | `admin` | `password123` |
| Guru | `198503152010011002` | `guru123` |
| Siswa | `0051234501` | `siswa123` |
| Orang tua | `orangtua1` | `ortu123` |

## Cara Menjalankan

```bash
npm install
npm start          # jalankan server (default port 3000, bisa override PORT=xxxx)
npm test           # jalankan seluruh test backend
```

## Catatan Lingkungan Penting: Drive Jaringan (WebDAV)

Folder proyek ini (`Y:\SIAKAD-web-II`) adalah **network drive (WebDAV)**,
bukan drive lokal biasa. Ini berdampak nyata:

- **Git tidak berfungsi sama sekali** di drive ini (`git init`/`git add`
  selalu gagal). Karena itu proyek ini **tidak memakai version control**
  selama pengembangan — semua perubahan dilakukan langsung lewat script.
- **Proses startup Node.js sangat lambat**: `require('express')` saja
  butuh sekitar **3 menit** sekali jalan di drive ini (diukur langsung),
  karena WebDAV sangat lambat untuk operasi baca file kecil-kecil berulang
  (Node harus mengecek banyak `package.json` di `node_modules`). Startup
  server penuh (termasuk seed database) bisa lebih lama lagi.
- Setelah proses benar-benar listening, performa **runtime** sudah diukur
  langsung dan **hasilnya bagus**:
  - `GET /api/...` (sudah login) -> **~7-20ms**.
  - `POST /api/auth/login` (hitung hash password) -> **~1.5 detik** (biaya
    scrypt, bukan I/O -- wajar).
  - File statis (`index.html`, `style.css`, halaman lain) -> permintaan
    **pertama** ke tiap file sekitar **0.6-0.9 detik** (baca pertama kali
    dari WebDAV), tapi permintaan **berikutnya ke file yang sama** turun
    jadi **~8ms** (sudah di-cache OS). Karena jumlah file statis proyek
    ini sedikit dan tetap, setelah semua file "disentuh" sekali, situs
    terasa cepat secara konsisten.

### Kesimpulan & Implikasi untuk deployment (Cloudflare Tunnel)

Karena Cloudflare Tunnel hanya meneruskan trafik ke `localhost:PORT`, dan
server ini **hanya lambat sekali di awal** (startup) lalu cepat
sesudahnya, menjalankan langsung dari `Y:\SIAKAD-web-II` **layak
dipakai untuk deployment**, dengan catatan:

- Server harus dibiarkan tetap hidup (jangan sering di-restart) karena
  setiap restart = tunggu beberapa menit lagi.
- Pakai process manager (lihat tutorial di bawah) supaya kalau server
  crash atau komputer restart, dia otomatis jalan lagi -- tanpa perlu
  menunggu manual tiap kali.

## Tutorial: Deploy dengan Cloudflare Tunnel

Asumsi: Windows, `cloudflared` belum terpasang, domain sudah terdaftar
di akun Cloudflare (gratis).

### 1. Install `cloudflared`

```powershell
winget install --id Cloudflare.cloudflared
```

Atau unduh installer `.msi` dari halaman rilis resmi Cloudflare lalu
jalankan seperti biasa. Cek instalasi:

```powershell
cloudflared --version
```

### 2. Login & buat tunnel

```powershell
cloudflared tunnel login
```

Ini membuka browser untuk memilih domain di akun Cloudflare-mu. Setelah
itu, buat tunnel baru (sekali saja, beri nama bebas misalnya `siakad`):

```powershell
cloudflared tunnel create siakad
```

Perintah ini mencetak sebuah **Tunnel ID** dan menyimpan file kredensial
`<TUNNEL_ID>.json` di `%USERPROFILE%\.cloudflared\`. Catat Tunnel ID-nya.

### 3. Arahkan subdomain ke tunnel

Pilih subdomain yang mau dipakai, misalnya `siakad.namadomainmu.com`:

```powershell
cloudflared tunnel route dns siakad siakad.namadomainmu.com
```

### 4. Buat file konfigurasi tunnel

Buat file `%USERPROFILE%\.cloudflared\config.yml`:

```yaml
tunnel: <TUNNEL_ID>
credentials-file: C:\Users\<USERNAME>\.cloudflared\<TUNNEL_ID>.json

ingress:
  - hostname: siakad.namadomainmu.com
    service: http://localhost:3099
  - service: http_status:404
```

Ganti `<TUNNEL_ID>`, `<USERNAME>`, dan port sesuai `PORT` yang dipakai
server (lihat langkah 5).

### 5. Jalankan server Node secara permanen

Supaya server tetap hidup (auto-restart kalau crash) tanpa perlu
terminal terbuka terus, pakai **PM2**:

```powershell
npm install -g pm2
cd Y:\SIAKAD-web-II
$env:PORT=3099
pm2 start server/server.js --name siakad --env production
pm2 save
```

Cek statusnya:

```powershell
pm2 status
pm2 logs siakad
```

> Catatan: startup pertama lewat PM2 tetap akan terlihat "diam" selama
> beberapa menit (lihat bagian performa di atas) -- itu normal, tunggu
> sampai `pm2 logs siakad` menampilkan
> `SIAKAD server listening on http://localhost:3099`.

### 6. Jalankan tunnel

Tes dulu secara manual:

```powershell
cloudflared tunnel run siakad
```

Kalau sudah jalan dan situs bisa diakses lewat
`https://siakad.namadomainmu.com`, pasang sebagai service Windows supaya
otomatis jalan saat komputer nyala:

```powershell
cloudflared service install
```

### 7. Verifikasi akhir

- Buka `https://siakad.namadomainmu.com` dari browser/HP lain (bukan
  komputer yang sama) -- pastikan halaman login tampil.
- Login dengan salah satu akun demo (lihat tabel Akun Demo di atas).
- Cek `pm2 logs siakad` dan `cloudflared tunnel info siakad` kalau ada
  masalah koneksi.

### Hal yang perlu diingat ke depannya

- **Ganti password demo** sebelum dipakai sungguhan, dan pertimbangkan
  menaikkan kembali parameter scrypt (`N: 2048` saat ini sengaja
  diturunkan untuk mempercepat testing) jika proyek ini dipakai lebih
  serius.
- **Session secret** di `server/app.js` masih hardcoded
  (`'siakad-dev-secret'`) -- untuk deployment nyata sebaiknya dipindah ke
  environment variable.
- Karena drive `Y:` adalah WebDAV, pastikan koneksi ke network share
  tersebut stabil -- kalau putus saat server jalan, proses bisa error saat
  membaca/menulis database atau file statis.
