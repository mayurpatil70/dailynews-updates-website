// Database adapter: Neon serverless (HTTP) in production, node-postgres for local Postgres.
let client = null;

function isLocalUrl(url) {
  return process.env.DB_DRIVER === 'pg' || /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url);
}

function createClient(url) {
  if (!url) {
    const err = new Error('DATABASE_URL is not configured');
    err.status = 503;
    throw err;
  }
  if (isLocalUrl(url)) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: url, max: 5 });
    return {
      driver: 'pg',
      query: (text, params = []) => pool.query(text, params).then((r) => r.rows),
      end: () => pool.end(),
    };
  }
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(url);
  return {
    driver: 'neon',
    query: (text, params = []) => sql.query(text, params),
    end: async () => {},
  };
}

function getDb() {
  if (!client) client = createClient(process.env.DATABASE_URL);
  return client;
}

async function resetDb() {
  if (client) await client.end();
  client = null;
}

module.exports = { getDb, resetDb };
