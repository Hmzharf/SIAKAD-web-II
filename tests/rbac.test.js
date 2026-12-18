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
