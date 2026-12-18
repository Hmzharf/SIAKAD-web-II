const path = require('node:path');
const fs = require('node:fs');
const { openDatabase } = require('./db');
const { seedIfEmpty } = require('./seed');
const { createApp } = require('./app');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = openDatabase(path.join(dataDir, 'siakad.db'));
seedIfEmpty(db);

const app = createApp(db);
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SIAKAD server listening on http://localhost:${PORT}`);
});
