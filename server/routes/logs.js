const express = require('express');

function logsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(db.prepare('SELECT * FROM log_aktivitas ORDER BY waktu DESC LIMIT 200').all());
  });

  return router;
}

module.exports = { logsRouter };
