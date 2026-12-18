const { DatabaseSync } = require('node:sqlite');
const { initSchema } = require('../../server/db');
const { seedIfEmpty } = require('../../server/seed');
const { createApp } = require('../../server/app');

function makeTestApp() {
  const db = new DatabaseSync(':memory:');
  initSchema(db);
  seedIfEmpty(db);
  const app = createApp(db);
  return { db, app };
}

module.exports = { makeTestApp };
