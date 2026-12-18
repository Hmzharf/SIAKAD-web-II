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
