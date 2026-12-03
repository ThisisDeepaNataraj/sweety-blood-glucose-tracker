const { Pool, types } = require('pg');
const env = require('../config/env');

// Return PostgreSQL DATE (OID 1082) as raw 'YYYY-MM-DD' strings to prevent timezone shifts.
types.setTypeParser(1082, (value) => value);

const poolConfig = env.databaseUrl
  ? { connectionString: env.databaseUrl }
  : {
      host: env.pg.host,
      port: env.pg.port,
      database: env.pg.database,
      user: env.pg.user,
      password: env.pg.password,
    };

const pool = new Pool({
  ...poolConfig,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const query = (text, params = []) => pool.query(text, params);

/**
 * Executes an async callback inside a PostgreSQL transaction.
 * Automatically commits on success and rolls back on any error.
 */
async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_rollbackErr) {
      // Preserve original error
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  query,
  withTransaction,
};
