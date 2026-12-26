const express = require('express');
const pool = require('../db');
// Logger terstruktur diaktifkan pada Tahap 3 (feature/observability).
// const { log } = require('../middleware/logger');

const router = express.Router();

router.get('/', async (req, res) => {
  const environment = process.env.DEPLOY_ENV || 'development';
  const version = process.env.APP_VERSION || '1.0.0';
  const timestamp = new Date().toISOString();
  const uptime = Math.floor(process.uptime());

  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      status: 'ok',
      database: 'connected',
      uptime,
      environment,
      version,
      timestamp,
    });
  } catch (err) {
    console.error(`Database healthcheck failed: ${err.message}`);

    return res.status(503).json({
      status: 'error',
      database: 'disconnected',
      uptime,
      environment,
      version,
      timestamp,
    });
  }
});

module.exports = router;
