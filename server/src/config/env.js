const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isTest = process.env.NODE_ENV === 'test';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
    : process.env.DATABASE_URL,
  pg: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT) || 5432,
    database: isTest
      ? process.env.TEST_PGDATABASE || 'sweety_test_db'
      : process.env.PGDATABASE || 'sweety_db',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
  },
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest ? 'sweety-test-only-jwt-secret-key-do-not-use-in-prod' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'sweety_token',
};

if (!env.jwtSecret && !isTest) {
  if (env.isProduction) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  env.jwtSecret = 'sweety-local-dev-secret-change-me';
}

module.exports = env;
