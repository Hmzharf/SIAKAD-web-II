# SIAKAD Backend + SQLite + Role-Based Access Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the pure client-side/localStorage SIAKAD app with a real Node.js + Express + SQLite backend, 4-role authentication (Admin, Guru, Siswa, Orang Tua), and three differentiator features: Early Warning, Log Aktivitas, and QR rapor verification -- with new UI surfaces built to the project's existing distinctive glassmorphism identity, not generic dashboard/AI-slop chrome.

**Architecture:** Express app (`server/app.js`, built by a `createApp(db)` factory for testability) serves the existing static front-end (`index.html`, `pages/`, `assets/`) and a REST JSON API under `/api/*`. Node's built-in `node:sqlite` (`DatabaseSync`) is the database -- no native build step required. Session-based auth (`express-session`) with passwords hashed via Node's built-in `node:crypto` `scrypt` (no `bcrypt` native dependency). Role checks happen twice: Express middleware rejects (403) disallowed API calls, and front-end JS hides nav items / redirects for pages a role can't use.

**Tech Stack:** Node.js (v22+), Express, express-session, `node:sqlite`, `node:crypto`, `node:test` + `supertest` for backend tests. No build tooling; front-end stays vanilla JS/CSS.

**Spec:** This plan implements the design agreed across the conversation (chat history). Key decisions below restate the spec so this plan is self-contained.

## Global Constraints

- Must run with `npm install && npm start` from the project root, no native compilation.
- SQLite file lives at `server/data/siakad.db`, created and seeded automatically on first run if missing. Add `server/data/*.db` to `.gitignore`.
- Existing front-end visual design (glassmorphism CSS) is not changed -- only data wiring. New pages reuse the existing design tokens (see Design Notes below), never a different visual language.
- 4 roles: `admin`, `guru`, `siswa`, `orangtua`. Seed exactly one demo account per role (plus `orangtua` links to 2 demo siswa).
- Page access matrix (enforced both server-side via API and client-side via nav/redirect):
  - `dashboard.html`: admin, guru (with Early Warning list)
  - `data-master.html` (siswa): admin full CRUD; guru view + edit nilai only, no delete
  - `data-guru.html`: admin only
  - `data-kelas.html`: admin full CRUD; guru view-only
  - `form.html` (tambah siswa): admin only
  - `laporan.html`: admin/guru see all siswa; siswa sees only own
  - `pages/portal-ortu.html` (new): orangtua only
  - `pages/log-aktivitas.html` (new): admin only
  - `verify.html` (new): public, no auth
- Early Warning rule: a siswa is flagged if any `nilai_akhir < mata_pelajaran.kkm` OR count of `presensi.status = 'Alpa'` in the last 30 days >= 3.
- Log Aktivitas: record every login/logout and every create/update/delete on siswa, guru, kelas, nilai.
- Verifikasi Rapor: each rapor print issues one token row in `verifikasi_rapor`; QR rendered client-side via a CDN JS library (no server-side image generation); the public verify page returns whether the token is valid plus the siswa's name/kelas/semester it belongs to (no grades).

## Design Notes (anti-slop -- read before Tasks 15, 18, 19, 20)

The project already has a deliberate, specific visual identity documented in `docs/perancangan.md` paragraphs 2-3: Deep Navy/Indigo gradient background (`#0B132B` to `#1C2541` to `#111827`), glass cards (`rgba(255,255,255,0.07)` + blur), cyan/emerald accents (`--accent-primary #4CC9F0`, `--accent-success #06D6A0`, `--accent-warning #FFD166`, `--accent-danger #EF476F`), Plus Jakarta Sans/Inter type. Reuse these tokens exactly -- do not invent a new palette or type system for the new pages. The risk here is not "no design system," it is bolting generic SaaS-dashboard or AI-generated tropes onto an already-distinctive system. When building or touching UI in Tasks 15, 18, 19, 20, explicitly avoid:
- ALL-CAPS tracked-out eyebrow labels above headings.
- Arrow suffixes on buttons or links.
- Treating every panel as an identical rounded card with the same soft grey shadow regardless of what it contains or how important it is.
- Numbered 01/02/03 markers on content that isn't actually a sequence.
- Decorating empty/success states with unnecessary mood copy ("All good!", "Nothing to see here") -- say the actual state plainly or say nothing.

Per-page guidance:
- Early Warning banner (Task 15 dashboard panel, Task 18 portal-ortu): give it real visual weight, not a generic colored-left-border alert card. Use `--accent-danger` as a background wash on a full-width band, plain-language copy written from the reader's perspective ("Ananda butuh perhatian: 3x alpa bulan ini, nilai Bahasa Inggris di bawah KKM"). When nothing is flagged, show nothing, or one quiet line -- not a cheerful card.
- Log Aktivitas (Task 19): it's genuinely tabular machine data (timestamps, action codes) -- a monospace treatment for the `waktu`/`aksi` columns is a legitimate content-driven choice here, while `username`/`deskripsi` stay in the normal sans type. No ALL-CAPS column headers.
- verify.html (Task 20): standalone document-authenticity page reached by scanning a QR, not a dashboard view -- no sidebar, no app chrome. Centered card, large check/cross glyph as the focal element, siswa identity as supporting text beneath it.

## Review Focus

- Login with a correct username but wrong password, or a disabled/missing user -- must return 401 without leaking which part was wrong.
- A `guru`-role session calling a `siswa`-delete or `guru`-write endpoint directly (bypassing hidden UI) -- must get 403 from the API itself, not just a hidden button.
- A `siswa` or `orangtua` session requesting another siswa's `nisn` data (nilai, presensi, rapor, verifikasi) -- must get 403, not just filtered UI.
- An expired/missing session hitting any `/api/*` route -- must get 401, and static HTML pages must redirect to login client-side.
- The public verify endpoint with an unknown or malformed token -- must return a clear "not valid" result, not a 500 or a stack trace.

---

## File Structure

```
server/
  app.js                     - createApp(db) factory: session mw, static, mounts routes
  server.js                  - require('./app') + db bootstrap, app.listen
  db.js                      - openDatabase(path), initSchema(db)
  seed.js                    - seedIfEmpty(db) - migrates DEFAULT_STUDENTS/TEACHERS/CLASSES + new tables
  auth-utils.js              - hashPassword(password), verifyPassword(password, stored)
  middleware/
    rbac.js                  - requireAuth(req,res,next), requireRole(...roles)
  lib/
    activity-log.js          - logActivity(db, {userId, username, aksi, deskripsi})
    early-warning.js         - getFlaggedSiswa(db, { nisnList? }) -> array
  routes/
    auth.js                  - POST /login, POST /logout, GET /me
    siswa.js                 - /api/siswa CRUD
    guru.js                  - /api/guru CRUD
    kelas.js                 - /api/kelas CRUD
    nilai.js                 - /api/nilai CRUD + /api/early-warning + /api/mata-pelajaran
    presensi.js              - /api/presensi CRUD
    ortu.js                  - /api/ortu/anak, /api/ortu/anak/:nisn/rapor, /presensi
    logs.js                  - GET /api/logs (admin only)
    verifikasi.js            - POST /api/laporan/:nisn/verifikasi, GET /api/verifikasi/:token (public)

tests/
  helpers/make-test-app.js   - builds an in-memory DatabaseSync + createApp for each test file
  auth.test.js
  rbac.test.js
  siswa.test.js
  guru.test.js
  kelas.test.js
  nilai-early-warning.test.js
  presensi.test.js
  ortu.test.js
  logs.test.js
  verifikasi.test.js

assets/js/
  api.js                     - fetch wrappers: apiGet/apiPost/apiPut/apiDelete, getCurrentUser()
  main.js                    - MODIFY: drop localStorage mock data, add role-based nav filter + page guard, logout via API
  dashboard.js               - MODIFY: fetch stats + early warning list from API
  data-master.js             - MODIFY: CRUD via API, hide delete for guru
  data-guru.js               - MODIFY: CRUD via API (admin only; page itself guarded)
  data-kelas.js              - MODIFY: CRUD via API, read-only mode for guru
  laporan.js                 - NEW (extracted from inline script in laporan.html): role-scoped data fetch, QR generation + print flow
  portal-ortu.js             - NEW: anak selector, nilai/presensi view, early warning banner
  log-aktivitas.js           - NEW: admin log table

pages/
  portal-ortu.html           - NEW
  log-aktivitas.html         - NEW
  (existing pages get small script-tag/markup edits, listed per task)

verify.html                  - NEW: public page that calls GET /api/verifikasi/:token and renders result
index.html                   - MODIFY: login form posts to /api/auth/login
package.json                 - NEW
.gitignore                   - MODIFY: add node_modules/, server/data/*.db
```

---

### Task 1: Project scaffold & dependencies

**Files:**
- Create: `package.json`
- Modify: `.gitignore`

**Interfaces:**
- Produces: `npm start` runs `node server/server.js`; `npm test` runs `node --test tests/`.

- [ ] **Step 1: Create `package.json`** with `"type": "commonjs"`, dependencies `express`, `express-session`, devDependency `supertest`, and scripts `"start": "node server/server.js"`, `"test": "node --test tests/"`.
- [ ] **Step 2: Run `npm install`** -- Expected: installs without native build errors.
- [ ] **Step 3: Add to `.gitignore`**: `node_modules/` and `server/data/*.db`.
- [ ] **Step 4: Commit**
  ```bash
  git add package.json package-lock.json .gitignore
  git commit -m "scaffold backend project (express, express-session, supertest)"
  ```

---

### Task 2: Database schema, seed data, and node:sqlite wrapper

**Files:**
- Create: `server/db.js`, `server/seed.js`
- Test: `tests/helpers/make-test-app.js`, `tests/db-seed.test.js`

**Interfaces:**
- Produces:
  - `openDatabase(path: string) -> DatabaseSync`
  - `initSchema(db: DatabaseSync) -> void`
  - `seedIfEmpty(db: DatabaseSync) -> void` (no-op if `users` already has rows)
  - Tables: `users`, `siswa`, `guru`, `kelas`, `mata_pelajaran`, `nilai`, `presensi`, `wali_siswa`, `log_aktivitas`, `verifikasi_rapor`.

**Schema (exact columns):**
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','guru','siswa','orangtua')),
  nip TEXT, nisn TEXT, nama TEXT,
  status_aktif TEXT NOT NULL DEFAULT 'Aktif'
);
CREATE TABLE siswa (
  nisn TEXT PRIMARY KEY, nama TEXT, gender TEXT, kelas TEXT, jurusan TEXT,
  no_hp TEXT, alamat TEXT, status TEXT
);
CREATE TABLE guru (
  nip TEXT PRIMARY KEY, nama TEXT, gender TEXT, mapel TEXT,
  no_hp TEXT, email TEXT, status TEXT, kepegawaian TEXT
);
CREATE TABLE kelas (
  id TEXT PRIMARY KEY, kode TEXT, nama TEXT, tingkat TEXT, jurusan TEXT,
  wali_kelas TEXT, jumlah_siswa INTEGER, kapasitas INTEGER, ruangan TEXT
);
CREATE TABLE mata_pelajaran (
  id TEXT PRIMARY KEY, nama TEXT, kkm INTEGER, sks_jam INTEGER
);
CREATE TABLE nilai (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nisn TEXT NOT NULL, id_mapel TEXT NOT NULL,
  nilai_tugas REAL, nilai_uts REAL, nilai_uas REAL, nilai_akhir REAL, predikat TEXT
);
CREATE TABLE presensi (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nisn TEXT NOT NULL,
  tanggal TEXT NOT NULL, status TEXT CHECK(status IN ('Hadir','Sakit','Izin','Alpa'))
);
CREATE TABLE wali_siswa (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, nisn TEXT NOT NULL
);
CREATE TABLE log_aktivitas (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, username TEXT,
  aksi TEXT NOT NULL, deskripsi TEXT, waktu TEXT NOT NULL
);
CREATE TABLE verifikasi_rapor (
  token TEXT PRIMARY KEY, nisn TEXT NOT NULL, semester TEXT, tahun_ajaran TEXT,
  dibuat_oleh TEXT, waktu TEXT NOT NULL
);
```

- [ ] **Step 1: Implement `initSchema(db)` in `server/db.js`** running the `CREATE TABLE IF NOT EXISTS` statements above, and `openDatabase(path)` that does `new (require('node:sqlite').DatabaseSync)(path)`, calls `initSchema`, returns the db.
- [ ] **Step 2: Implement `seedIfEmpty(db)` in `server/seed.js`**:
  - Migrate the 6 `DEFAULT_STUDENTS`, 6 `DEFAULT_TEACHERS`, 6 `DEFAULT_CLASSES` objects from `assets/js/main.js` (lines 11-222) into `siswa`, `guru`, `kelas` insert statements with matching field values.
  - Insert 4 `mata_pelajaran` rows: Pemrograman Web (kkm 75), Basis Data (kkm 75), Pemrograman Berorientasi Objek (kkm 75), Bahasa Inggris (kkm 75).
  - Insert `nilai` rows for every siswa times every mapel with plausible `nilai_tugas/uts/uas` and computed `nilai_akhir = round(tugas*0.3 + uts*0.3 + uas*0.4)`, `predikat` A(>=90)/B(>=80)/C(>=75)/D(<75). Force siswa `STD-003` to have one `nilai_akhir` below 75.
  - Insert `presensi` rows for each siswa for the last 30 days, mostly `Hadir`; give `STD-003` three `Alpa` rows in that window.
  - Insert users: `admin`/`password123` role `admin`; username `198503152010011002` (TCH-001 nip) password `guru123` role `guru`; username `0051234501` (STD-001 nisn) password `siswa123` role `siswa`; username `orangtua1` password `ortu123` role `orangtua`.
  - Insert `wali_siswa` rows linking `orangtua1`'s user id to `STD-001` and `STD-002`.
  - Guard: `if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return;` at top.
- [ ] **Step 3: Create `tests/helpers/make-test-app.js`** exporting `function makeTestApp()` that opens `openDatabase(':memory:')`, calls `seedIfEmpty(db)`, returns `{ db }` for now.
- [ ] **Step 4: Write test `tests/db-seed.test.js`**
  ```js
  const { test } = require('node:test');
  const assert = require('node:assert');
  const { makeTestApp } = require('./helpers/make-test-app');

  test('seed populates all core tables', () => {
    const { db } = makeTestApp();
    assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM siswa').get().c, 6);
    assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM guru').get().c, 6);
    assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM kelas').get().c, 6);
    assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM users').get().c, 4);
    assert.ok(db.prepare('SELECT COUNT(*) c FROM nilai').get().c >= 24);
  });

  test('seedIfEmpty is idempotent', () => {
    const { db } = makeTestApp();
    const { seedIfEmpty } = require('../server/seed');
    seedIfEmpty(db);
    assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM users').get().c, 4);
  });
  ```
- [ ] **Step 5: Run `npm test`** -- Expected: both tests PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/db.js server/seed.js tests/
  git commit -m "add sqlite schema, seed data migrated from main.js mocks"
  ```

---

### Task 3: Auth utils, session app factory, login/logout/me

**Files:**
- Create: `server/auth-utils.js`, `server/app.js`, `server/routes/auth.js`
- Modify: `tests/helpers/make-test-app.js`
- Test: `tests/auth.test.js`

**Interfaces:**
- Consumes: `openDatabase`, `seedIfEmpty` from Task 2.
- Produces:
  - `hashPassword(plain) -> string` / `verifyPassword(plain, stored) -> boolean` (format `salt:hashHex`, `crypto.scryptSync`).
  - `createApp(db) -> express.Application` -- `express-session`, `express.json()`, `express.static(path.join(__dirname, '..'))`, mounts `/api/auth`.
  - `req.session.user = { id, username, role, nip, nisn }` on successful login.
  - `GET /api/auth/me` -- `401` if no session, else `200 {user}`.

- [ ] **Step 1: Write failing test `tests/auth.test.js`**
  ```js
  const { test } = require('node:test');
  const assert = require('node:assert');
  const request = require('supertest');
  const { makeTestApp } = require('./helpers/make-test-app');

  test('login with correct admin credentials succeeds and sets session', async () => {
    const { app } = makeTestApp();
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login').send({ username: 'admin', password: 'password123' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.user.role, 'admin');
    const me = await agent.get('/api/auth/me');
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.user.username, 'admin');
  });

  test('login with wrong password returns 401', async () => {
    const { app } = makeTestApp();
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
    assert.strictEqual(res.status, 401);
  });

  test('login with unknown username returns 401', async () => {
    const { app } = makeTestApp();
    const res = await request(app).post('/api/auth/login').send({ username: 'ghost', password: 'x' });
    assert.strictEqual(res.status, 401);
  });

  test('/api/auth/me without session returns 401', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/auth/me');
    assert.strictEqual(res.status, 401);
  });

  test('logout clears session', async () => {
    const { app } = makeTestApp();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ username: 'admin', password: 'password123' });
    await agent.post('/api/auth/logout');
    const me = await agent.get('/api/auth/me');
    assert.strictEqual(me.status, 401);
  });
  ```
- [ ] **Step 2: Update `tests/helpers/make-test-app.js`** to also `require('../../server/app').createApp(db)` and return `{ db, app }`.
- [ ] **Step 3: Run `npm test`** -- Expected: FAIL (modules missing).
- [ ] **Step 4: Implement `server/auth-utils.js`** per Interfaces.
- [ ] **Step 5: Implement `server/routes/auth.js`** exporting `authRouter(db)`: `POST /login` (401 on bad username/password with the same generic message), `POST /logout` (destroy session), `GET /me` (401 or 200+user).
- [ ] **Step 6: Implement `server/app.js`** exporting `createApp(db)` wiring session + static + `/api/auth`.
- [ ] **Step 7: Run `npm test`** -- Expected: PASS.
- [ ] **Step 8: Commit**
  ```bash
  git add server/auth-utils.js server/app.js server/routes/auth.js tests/
  git commit -m "add scrypt password auth, session-based login/logout/me"
  ```

---

### Task 4: RBAC middleware + activity log helper, wired into auth

**Files:**
- Create: `server/middleware/rbac.js`, `server/lib/activity-log.js`
- Modify: `server/routes/auth.js`
- Test: `tests/rbac.test.js`

**Interfaces:**
- Produces:
  - `requireAuth(req, res, next)` -- `401` if no `req.session.user`.
  - `requireRole(...roles)` -- middleware, `403` if role not included.
  - `logActivity(db, { userId, username, aksi, deskripsi }) -> void` -- inserts into `log_aktivitas`, `waktu = new Date().toISOString()`.

- [ ] **Step 1: Write failing test `tests/rbac.test.js`**
  ```js
  const { test } = require('node:test');
  const assert = require('node:assert');
  const express = require('express');
  const request = require('supertest');
  const { requireAuth, requireRole } = require('../server/middleware/rbac');

  function buildProbe(sessionUser) {
    const app = express();
    app.use((req, res, next) => { req.session = { user: sessionUser }; next(); });
    app.get('/probe', requireAuth, requireRole('admin'), (req, res) => res.json({ ok: true }));
    return app;
  }

  test('requireAuth rejects missing session user with 401', async () => {
    const res = await request(buildProbe(undefined)).get('/probe');
    assert.strictEqual(res.status, 401);
  });

  test('requireRole rejects wrong role with 403', async () => {
    const res = await request(buildProbe({ role: 'guru' })).get('/probe');
    assert.strictEqual(res.status, 403);
  });

  test('requireRole allows matching role with 200', async () => {
    const res = await request(buildProbe({ role: 'admin' })).get('/probe');
    assert.strictEqual(res.status, 200);
  });
  ```
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/middleware/rbac.js`** per Interfaces.
- [ ] **Step 4: Run `npm test`** -- Expected: PASS.
- [ ] **Step 5: Implement `server/lib/activity-log.js`** per Interfaces.
- [ ] **Step 6: Modify `server/routes/auth.js`**: log `aksi:'login'` on success, `aksi:'logout'` before destroy.
- [ ] **Step 7: Extend `tests/auth.test.js`** asserting a `log_aktivitas` row with `aksi='login'` exists after login.
- [ ] **Step 8: Run `npm test`** -- Expected: PASS.
- [ ] **Step 9: Commit**
  ```bash
  git add server/middleware/rbac.js server/lib/activity-log.js server/routes/auth.js tests/
  git commit -m "add RBAC middleware and activity logging on login/logout"
  ```

---

### Task 5: Siswa API

**Files:**
- Create: `server/routes/siswa.js`
- Modify: `server/app.js`
- Test: `tests/siswa.test.js`

**Interfaces:**
- Produces `siswaRouter(db)`:
  - `GET /api/siswa` -- admin/guru: all; siswa: own row only; orangtua: own children only.
  - `GET /api/siswa/:nisn` -- same scoping, 403 outside scope.
  - `POST /api/siswa`, `PUT /api/siswa/:nisn`, `DELETE /api/siswa/:nisn` -- admin only.
  - Writes call `logActivity` (`create_siswa`/`update_siswa`/`delete_siswa`).

- [ ] **Step 1: Write failing test `tests/siswa.test.js`** -- admin lists all 6; siswa sees only own 1 row; siswa requesting another nisn gets 403; guru lists all but `POST` returns 403; admin `POST`+`DELETE` round-trip + matching log row.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/siswa.js`** per Interfaces.
- [ ] **Step 4: Mount**: `app.use('/api/siswa', requireAuth, siswaRouter(db))`.
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/siswa.js server/app.js tests/siswa.test.js
  git commit -m "add siswa API with per-role scoping"
  ```

---

### Task 6: Guru API (admin-only) and Kelas API (admin write, guru read-only)

**Files:**
- Create: `server/routes/guru.js`, `server/routes/kelas.js`
- Modify: `server/app.js`
- Test: `tests/guru.test.js`, `tests/kelas.test.js`

**Interfaces:**
- `guruRouter(db)` -- mounted behind `requireRole('admin')` (guru has zero access per the matrix).
- `kelasRouter(db)` -- `GET` allowed admin+guru; `POST/PUT/DELETE` admin only.

- [ ] **Step 1: Write failing tests** -- guru/siswa/orangtua get 403 on every `/api/guru` route, admin full CRUD works; kelas guru `GET` 200 / `POST` 403, admin full CRUD 200 with log rows on writes.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/guru.js`**, `server/routes/kelas.js`, both logging writes.
- [ ] **Step 4: Mount**: `app.use('/api/guru', requireAuth, requireRole('admin'), guruRouter(db))`; `app.use('/api/kelas', requireAuth, kelasRouter(db))` (per-method role check inside).
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/guru.js server/routes/kelas.js server/app.js tests/
  git commit -m "add guru (admin-only) and kelas (admin write / guru read) APIs"
  ```

---

### Task 7: Mata Pelajaran + Nilai API, plus Early Warning endpoint

**Files:**
- Create: `server/routes/nilai.js`, `server/lib/early-warning.js`
- Modify: `server/app.js`
- Test: `tests/nilai-early-warning.test.js`

**Interfaces:**
- `getFlaggedSiswa(db, { nisnList } = {}) -> Array<{ nisn, nama, reasons: string[] }>` (`reasons` includes `'nilai_di_bawah_kkm'` and/or `'alpa_berlebih'`).
- `nilaiRouter(db)`:
  - `GET /api/nilai?nisn=` -- admin/guru any/all; siswa own only; orangtua own children only.
  - `POST /api/nilai`, `PUT /api/nilai/:id` -- admin, guru. `DELETE /api/nilai/:id` -- admin only.
  - `GET /api/mata-pelajaran` -- any authenticated role.
  - `GET /api/early-warning` -- admin/guru full list; orangtua filtered to own children; siswa 403.
  - Writes log `create_nilai`/`update_nilai`/`delete_nilai`.

- [ ] **Step 1: Write failing test `tests/nilai-early-warning.test.js`** -- `getFlaggedSiswa` includes seeded `STD-003` with both reasons; `GET /api/early-warning` as admin includes `STD-003`; as siswa 403; as orangtua without `STD-003` as a child excludes it; guru `PUT /api/nilai/:id` 200; guru `DELETE /api/nilai/:id` 403.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/lib/early-warning.js`** -- join `nilai`+`mata_pelajaran` for below-KKM, `presensi` for Alpa>=3 in last 30 days, merge by nisn.
- [ ] **Step 4: Implement `server/routes/nilai.js`** per Interfaces (mata-pelajaran route can live in this same router).
- [ ] **Step 5: Mount**: `app.use('/api/nilai', requireAuth, nilaiRouter(db))` (include mata-pelajaran path consistently with Step 4's choice).
- [ ] **Step 6: Run `npm test`** -- Expected: PASS.
- [ ] **Step 7: Commit**
  ```bash
  git add server/routes/nilai.js server/lib/early-warning.js server/app.js tests/
  git commit -m "add nilai API, mata pelajaran list, and early warning endpoint"
  ```

---

### Task 8: Presensi API

**Files:**
- Create: `server/routes/presensi.js`
- Modify: `server/app.js`
- Test: `tests/presensi.test.js`

**Interfaces:**
- `presensiRouter(db)`: `GET /api/presensi?nisn=` (same scoping as nilai); `POST` admin/guru; `DELETE /:id` admin only; writes log `create_presensi`/`delete_presensi`.

- [ ] **Step 1: Write failing test `tests/presensi.test.js`** -- siswa own-nisn `GET` 200; other nisn 403; guru `POST` 200+log; guru `DELETE` 403; admin `DELETE` 200.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/presensi.js`** per Interfaces.
- [ ] **Step 4: Mount**: `app.use('/api/presensi', requireAuth, presensiRouter(db))`.
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/presensi.js server/app.js tests/presensi.test.js
  git commit -m "add presensi API with per-role scoping"
  ```

---

### Task 9: Orang Tua API

**Files:**
- Create: `server/routes/ortu.js`
- Modify: `server/app.js`
- Test: `tests/ortu.test.js`

**Interfaces:**
- `ortuRouter(db)`, mounted behind `requireRole('orangtua')`:
  - `GET /api/ortu/anak` -- `{ nisn, nama, kelas }[]` from caller's `wali_siswa` rows.
  - `GET /api/ortu/anak/:nisn/rapor` -- 403 if not own child.
  - `GET /api/ortu/anak/:nisn/presensi` -- 403 if not own child.

- [ ] **Step 1: Write failing test `tests/ortu.test.js`** -- `orangtua1` sees 2 anak (`STD-001`,`STD-002`); rapor for own child 200; rapor for `STD-003` 403; guru session on `/api/ortu/anak` 403.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/ortu.js`** (reuse nilai/presensi query logic from Tasks 7-8 where reasonable).
- [ ] **Step 4: Mount**: `app.use('/api/ortu', requireAuth, requireRole('orangtua'), ortuRouter(db))`.
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/ortu.js server/app.js tests/ortu.test.js
  git commit -m "add orang tua API scoped to linked anak via wali_siswa"
  ```

---

### Task 10: Log Aktivitas API (admin-only)

**Files:**
- Create: `server/routes/logs.js`
- Modify: `server/app.js`
- Test: `tests/logs.test.js`

**Interfaces:**
- `logsRouter(db)` -- `GET /api/logs` returns 200 most recent `log_aktivitas` rows, `waktu DESC`. Mounted behind `requireRole('admin')`.

- [ ] **Step 1: Write failing test `tests/logs.test.js`** -- admin `GET /api/logs` 200 with a `login` row after logging in; guru/siswa/orangtua 403.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/logs.js`** per Interfaces.
- [ ] **Step 4: Mount**: `app.use('/api/logs', requireAuth, requireRole('admin'), logsRouter(db))`.
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/logs.js server/app.js tests/logs.test.js
  git commit -m "add admin-only activity log listing API"
  ```

---

### Task 11: Verifikasi Rapor (token issue + public verify JSON)

**Files:**
- Create: `server/routes/verifikasi.js`
- Modify: `server/app.js`
- Test: `tests/verifikasi.test.js`

**Interfaces:**
- `verifikasiRouter(db)`:
  - `POST /api/laporan/:nisn/verifikasi` -- admin/guru any nisn; siswa own nisn only; orangtua 403. Body `{ semester, tahunAjaran }`. Generates `token = crypto.randomBytes(16).toString('hex')`, inserts into `verifikasi_rapor`, responds `200 { token }`.
  - `GET /api/verifikasi/:token` -- no auth, mounted directly on `app` ahead of any auth-gated mounts. Unknown token -> `200 { valid: false }` (never a non-2xx or 500). Known token -> `200 { valid: true, nama, kelas, semester, tahunAjaran }`.

- [ ] **Step 1: Write failing test `tests/verifikasi.test.js`** -- admin `POST` returns a `token`; siswa `POST` own nisn 200, other nisn 403; `GET /api/verifikasi/<token>` with no session returns `{valid:true, nama:...}`; `GET /api/verifikasi/not-a-real-token` returns `{valid:false}` with status 200.
- [ ] **Step 2: Run `npm test`** -- Expected: FAIL.
- [ ] **Step 3: Implement `server/routes/verifikasi.js`** per Interfaces.
- [ ] **Step 4: Mount**: `app.use('/api/laporan', requireAuth, verifikasiRouter(db))` for the POST route; register `GET /api/verifikasi/:token` directly on `app`, unauthenticated.
- [ ] **Step 5: Run `npm test`** -- Expected: PASS.
- [ ] **Step 6: Commit**
  ```bash
  git add server/routes/verifikasi.js server/app.js tests/verifikasi.test.js
  git commit -m "add rapor verification token issuance and public verify JSON endpoint"
  ```

---

### Task 12: server.js bootstrap

**Files:**
- Create: `server/server.js`

- [ ] **Step 1: Implement `server/server.js`**: create `server/data/` via `fs.mkdirSync(..., {recursive:true})`, `const db = openDatabase(path.join(__dirname,'data','siakad.db'))`, `seedIfEmpty(db)`, `const app = createApp(db)`, `app.listen(process.env.PORT || 3000, ...)`.
- [ ] **Step 2: Manually run `npm start`** -- Expected: logs listening message, `server/data/siakad.db` file is created.
- [ ] **Step 3: Commit**
  ```bash
  git add server/server.js
  git commit -m "wire server bootstrap: create data dir, open db, seed, listen"
  ```

---

### Task 13: Front-end api.js fetch helpers + login page wiring

**Files:**
- Create: `assets/js/api.js`
- Modify: `index.html` (lines 99-145)

**Interfaces:**
- `apiGet/apiPost/apiPut/apiDelete(path, body?)` -- `fetch` with `credentials:'same-origin'`, JSON body/response, throws `Error(serverErrorMessage)` on non-2xx.
- `getCurrentUser()` -- calls `/api/auth/me`, returns `user` or `null` on 401 (caught, not thrown).
- `ROLE_HOME = { admin:'pages/dashboard.html', guru:'pages/dashboard.html', siswa:'pages/laporan.html', orangtua:'pages/portal-ortu.html' }`.

- [ ] **Step 1: Implement `assets/js/api.js`** per Interfaces.
- [ ] **Step 2: Modify `index.html`**: replace the hardcoded credential check with `await apiPost('/api/auth/login', {username, password})`; redirect via `ROLE_HOME[role]` on success, `showToast(...,"danger")` on failure. Add `<script src="assets/js/api.js"></script>` before the existing inline script. Remove the pre-filled `value="admin"`/`value="password123"` on the inputs.
- [ ] **Step 3: Manually verify**: `npm start`, log in as each of the 4 seeded accounts, confirm each redirects toward its `ROLE_HOME`.
- [ ] **Step 4: Commit**
  ```bash
  git add assets/js/api.js index.html
  git commit -m "wire login page to real /api/auth/login, add fetch helper module"
  ```

---

### Task 14: main.js -- drop localStorage mocks, role-based nav guard, API logout

**Files:**
- Modify: `assets/js/main.js`, every `pages/*.html` (script tag ordering)

**Interfaces:**
- Consumes: `getCurrentUser`, `apiPost` from `api.js` (must load before `main.js` on every page).
- Produces:
  - Removes `DEFAULT_STUDENTS`/`DEFAULT_TEACHERS`/`DEFAULT_CLASSES` and the six `get*Data`/`save*Data` functions (lines 11-277 of the current file).
  - `NAV_RULES = { 'dashboard.html':['admin','guru'], 'data-master.html':['admin','guru'], 'data-guru.html':['admin'], 'data-kelas.html':['admin','guru'], 'form.html':['admin'], 'laporan.html':['admin','guru','siswa'], 'portal-ortu.html':['orangtua'], 'log-aktivitas.html':['admin'] }`.
  - `async function guardPageAccess()` -- fetches current user; redirects to login if none; redirects to `ROLE_HOME[user.role]` if the current page isn't in that role's `NAV_RULES` entry; else calls `filterSidebarForRole(user.role)`, sets `window.currentUser = user`, returns `user`.
  - `function filterSidebarForRole(role)` -- hides the parent `<li>` of any `.nav-link` whose target page isn't allowed for `role`.
  - `setupLogoutButton` now awaits `apiPost('/api/auth/logout', {})` before redirecting.

- [ ] **Step 1: Delete** the mock-data block (`DEFAULT_STUDENTS` through `saveClassesData`) and its three init calls inside `DOMContentLoaded`.
- [ ] **Step 2: Implement `NAV_RULES`, `guardPageAccess`, `filterSidebarForRole`** per Interfaces.
- [ ] **Step 3: Modify `DOMContentLoaded`**: make it `async`; first line `const user = await guardPageAccess(); if (!user) return;`.
- [ ] **Step 4: Modify `setupLogoutButton`** per Interfaces, keeping the existing `confirm()` dialog.
- [ ] **Step 5: Add `<script src="../assets/js/api.js"></script>` before `main.js`'s script tag in every `pages/*.html` file** (and `assets/js/api.js` already added to `index.html` in Task 13).
- [ ] **Step 6: Manually verify**: siswa visiting `pages/dashboard.html` directly redirects to `pages/laporan.html`; admin sees all sidebar links; guru doesn't see "Data Guru"/"Tambah Siswa".
- [ ] **Step 7: Commit**
  ```bash
  git add assets/js/main.js pages/*.html
  git commit -m "replace localStorage mocks with session check, role-based nav guard"
  ```

---

### Task 15: Dashboard -- real stats + Early Warning panel

**Files:**
- Modify: `assets/js/dashboard.js`, `pages/dashboard.html`

Follow the Design Notes section above for the Early Warning panel treatment.

- [ ] **Step 1: Read `assets/js/dashboard.js`** to find exactly how the 4 stat cards and 2 Chart.js datasets currently source their numbers (not read during planning).
- [ ] **Step 2: Replace the mock-sourced numbers** with `apiGet('/api/siswa')`, `apiGet('/api/guru')`, `apiGet('/api/kelas')`, `apiGet('/api/presensi')`; compute rata-rata kehadiran as `(Hadir count / total presensi rows) * 100`.
- [ ] **Step 3: Add a "Perlu Perhatian" panel** to `pages/dashboard.html` (heading + `<div id="earlyWarningList">`), populated in `dashboard.js` from `apiGet('/api/early-warning')` -- one row per flagged siswa, `nama` + `reasons` in plain Indonesian, styled per the Design Notes (full-width danger-wash band, not a generic bordered card), hidden entirely when the list is empty.
- [ ] **Step 4: Manually verify**: admin dashboard shows 6/6/6 counts and `STD-003` in the Perlu Perhatian panel with both reasons.
- [ ] **Step 5: Commit**
  ```bash
  git add assets/js/dashboard.js pages/dashboard.html
  git commit -m "dashboard: fetch real stats from API, add early warning panel"
  ```

---

### Task 16: Data Siswa / Data Guru / Data Kelas pages -- switch CRUD to API

**Files:**
- Modify: `assets/js/data-master.js`, `assets/js/data-guru.js`, `assets/js/data-kelas.js`

- [ ] **Step 1: Read all three current files** to find their localStorage call sites (not captured during planning).
- [ ] **Step 2: In `data-master.js`**: replace localStorage calls with `apiGet/apiPost/apiPut/apiDelete` against `/api/siswa`; if `window.currentUser.role === 'guru'`, hide the delete control, and point the edit flow at a nilai sub-form (`apiGet('/api/nilai?nisn=...')` + `apiPut('/api/nilai/:id')`) instead of the siswa-record edit the API would 403 anyway.
- [ ] **Step 3: In `data-guru.js`**: replace localStorage calls with `/api/guru` equivalents (page is admin-only, no role branching needed).
- [ ] **Step 4: In `data-kelas.js`**: replace localStorage calls with `/api/kelas` equivalents; hide Tambah/Edit/Hapus controls entirely when `window.currentUser.role === 'guru'`.
- [ ] **Step 5: Manually verify**: admin add/edit/delete round-trips on siswa, guru, kelas survive a page reload; guru sees no delete on data-master/data-kelas and cannot reach data-guru.
- [ ] **Step 6: Commit**
  ```bash
  git add assets/js/data-master.js assets/js/data-guru.js assets/js/data-kelas.js
  git commit -m "data pages: replace localStorage CRUD with API calls, role-gate guru UI"
  ```

---

### Task 17: Laporan page -- role-scoped rapor + QR verification

**Files:**
- Create: `assets/js/laporan.js` (extracted from `pages/laporan.html`'s inline script)
- Modify: `pages/laporan.html`

- [ ] **Step 1: Read `pages/laporan.html`'s current inline script in full** (not read during planning) to find the existing CSV export and print logic to preserve as-is.
- [ ] **Step 2: Extract the inline script into `assets/js/laporan.js`**, swapping any mock nilai source for `apiGet('/api/nilai?nisn=')`/`apiGet('/api/presensi?nisn=')`; keep the CSV export and `@media print` behavior unchanged; for admin/guru show the existing siswa picker, for siswa load directly via `window.currentUser.nisn` with the picker hidden.
- [ ] **Step 3: Add the QR CDN script tag** (`https://cdn.jsdelivr.net/npm/qrcode@1/build/qrcode.min.js`) and a `<canvas id="raporQrCanvas">` inside the printable letterhead area in `pages/laporan.html`.
- [ ] **Step 4: Implement the "Cetak Rapor" handler**: `apiPost('/api/laporan/'+nisn+'/verifikasi', {semester, tahunAjaran})` -> `{token}` -> `QRCode.toCanvas(canvasEl, location.origin + '/verify.html?token=' + token)` -> `window.print()`.
- [ ] **Step 5: Manually verify**: siswa sees only own rapor (no picker); admin print flow renders a QR; opening the printed verify URL without a session cookie shows the siswa's name; a garbage token shows an invalid result.
- [ ] **Step 6: Commit**
  ```bash
  git add assets/js/laporan.js pages/laporan.html
  git commit -m "laporan: role-scoped data via API, QR rapor verification on print"
  ```

---

### Task 18: Portal Orang Tua page (new)

**Files:**
- Create: `pages/portal-ortu.html`, `assets/js/portal-ortu.js`

Follow the Design Notes section above, especially for the Early Warning banner.

- [ ] **Step 1: Copy `pages/laporan.html`'s layout shell** (sidebar, head includes, `api.js`/`main.js` script tags) as the starting point, stripping admin/guru-only CSV/print controls.
- [ ] **Step 2: Implement `assets/js/portal-ortu.js`**: fetch `/api/ortu/anak`; render a selector when there's more than one anak; on selection (or by default for the first anak) fetch rapor + presensi + check the anak's nisn against `/api/early-warning`; render nilai table, presensi summary (counts per status), and the Early Warning band per the Design Notes (shown only when flagged, with the specific reasons in plain language).
- [ ] **Step 3: Manually verify**: `orangtua1` sees both `STD-001` and `STD-002` selectable; switching the selector updates rapor/presensi/warning; no admin/guru-only sidebar links are visible (already filtered by Task 14's `NAV_RULES`).
- [ ] **Step 4: Commit**
  ```bash
  git add pages/portal-ortu.html assets/js/portal-ortu.js
  git commit -m "add orang tua portal page: multi-anak selector, rapor, presensi, early warning"
  ```

---

### Task 19: Log Aktivitas page (new, admin-only)

**Files:**
- Create: `pages/log-aktivitas.html`, `assets/js/log-aktivitas.js`
- Modify: every `pages/*.html` sidebar markup (new nav link)

Follow the Design Notes section above for the table's monospace/sans split.

- [ ] **Step 1: Copy `pages/data-kelas.html`'s layout shell** (table + filter input pattern) as the starting point.
- [ ] **Step 2: Implement `assets/js/log-aktivitas.js`**: fetch `/api/logs` on load, render rows (monospace `waktu`/`aksi`, sans `username`/`deskripsi`), wire the filter input to a client-side re-render.
- [ ] **Step 3: Add the new nav link** under the "SISTEM & PENGATURAN" section of the sidebar markup in every `pages/*.html` file, pointing at `log-aktivitas.html` (auto-hidden for non-admin roles by Task 14's `NAV_RULES`).
- [ ] **Step 4: Manually verify**: admin sees logged events (including earlier manual-testing logins) and new entries after performing an action elsewhere; guru doesn't see the nav link and is redirected away from the URL directly.
- [ ] **Step 5: Commit**
  ```bash
  git add pages/log-aktivitas.html assets/js/log-aktivitas.js pages/*.html
  git commit -m "add admin-only log aktivitas page and nav entry"
  ```

---

### Task 20: Public rapor verification page (verify.html)

**Files:**
- Create: `verify.html`

Follow the Design Notes section above: standalone centered card, no sidebar, large check/cross glyph as the focal element.

- [ ] **Step 1: Create `verify.html`** at the project root: reads `?token=` via `URLSearchParams`, calls `GET /api/verifikasi/<token>` (no credentials needed), renders a "Rapor Valid" state (siswa nama/kelas/semester/tahunAjaran) or a "Token tidak valid" state, styled with the project's existing glass-card tokens but without sidebar/app chrome.
- [ ] **Step 2: Manually verify**: a real token renders the valid state with correct siswa info; `verify.html?token=garbage` renders the invalid state without a console error; the page works with no cookies set (simulating a scan from an unauthenticated device).
- [ ] **Step 3: Commit**
  ```bash
  git add verify.html
  git commit -m "add standalone public rapor verification page"
  ```

---

### Task 21: README update

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Replace the "Cara Menjalankan Proyek" and feature-list sections** to describe `npm install && npm start`, the SQLite backend, the 4 seeded demo accounts with credentials, and the 3 differentiator features (Early Warning, Log Aktivitas, Verifikasi Rapor QR); remove the "tanpa dependensi server back-end" claim near the top of the file.
- [ ] **Step 2: Commit**
  ```bash
  git add README.md
  git commit -m "update README for backend + SQLite + role-based access architecture"
  ```

---

## Self-Review Notes

- **Spec coverage:** every access-matrix row has a task (Tasks 5-11 for API scoping, Task 14 for nav guard, Tasks 15-20 for pages). Early Warning (Tasks 7, 15, 18), Log Aktivitas (Tasks 4, 10, 19), Verifikasi Rapor (Tasks 11, 17, 20) each have backend + front-end coverage.
- **Review Focus coverage:** wrong-password/unknown-user -> Task 3; cross-role direct API calls -> Tasks 5-11; cross-nisn access for siswa/orangtua -> Tasks 5, 7-9; missing session on `/api/*` -> Task 4 (`requireAuth` on every mount); bad verify token -> Task 11.
- **Design coverage:** the "anti-slop" instruction is addressed by the Design Notes section (tokens reused, specific guidance per new surface) referenced from Tasks 15, 18, 19, 20, rather than bolted on as a generic polish pass at the end.
- **Proportion/ambiguity:** Tasks 15-17 include an explicit "read the file first" step because those files' current contents weren't read during planning -- intentional, since the plan can't pin exact line numbers for unseen files, but every new function name, endpoint, and data shape is still pinned.
