const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required');
}

let hostname;
try {
  hostname = new URL(connectionString).hostname.toLowerCase();
} catch {
  throw new Error('DATABASE_URL must be a valid connection URL');
}

const isLocalDevHost =
  process.env.NODE_ENV !== 'production' &&
  (hostname === 'localhost' || hostname === '127.0.0.1');

// Initialize PostgreSQL connection
const pool = new Pool({
  connectionString,
  ssl: isLocalDevHost ? false : { rejectUnauthorized: true }
});

module.exports = pool;