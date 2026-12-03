process.env.NODE_ENV = 'test';

const { pool } = require('../src/config/db');
const { runMigrations } = require('../src/db/migrate');

beforeAll(async () => {
  await runMigrations(pool);
});

afterAll(async () => {
  await pool.end();
});
