const { Pool } = require('pg');
const fs = require('node:fs');

function getDatabasePassword() {
  if (process.env.DB_PASSWORD_FILE) {
    return fs.readFileSync(process.env.DB_PASSWORD_FILE, 'utf8').trimEnd();
  }

  return process.env.DB_PASSWORD || 'nutech_dev_password';
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'nutech_db',
  user: process.env.DB_USER || 'nutech_user',
  password: getDatabasePassword(),
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

module.exports = pool;
