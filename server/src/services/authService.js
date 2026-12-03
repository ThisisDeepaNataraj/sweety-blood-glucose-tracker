const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const SALT_ROUNDS = 10;

function signAuthToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function registerUser({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.query(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
    [normalizedEmail]
  );

  if (existing.rowCount > 0) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const inserted = await db.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name.trim(), normalizedEmail, passwordHash]
  );

  const user = inserted.rows[0];
  const token = signAuthToken(user.id);

  return { user, token };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await db.query(
    `SELECT id, name, email, password_hash, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [normalizedEmail]
  );

  if (result.rowCount === 0) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const record = result.rows[0];
  const isMatch = await bcrypt.compare(password, record.password_hash);

  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const user = {
    id: record.id,
    name: record.name,
    email: record.email,
    created_at: record.created_at,
  };
  const token = signAuthToken(user.id);

  return { user, token };
}

module.exports = {
  registerUser,
  loginUser,
  signAuthToken,
};
