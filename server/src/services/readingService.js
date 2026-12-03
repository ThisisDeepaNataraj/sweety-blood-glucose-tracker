const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const {
  MAX_DAILY_READINGS,
  formatSlotDuplicateError,
} = require('../utils/constants');

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'Morning (fasting)' THEN 1
    WHEN 'After breakfast' THEN 2
    WHEN 'After lunch' THEN 3
    WHEN 'After dinner' THEN 4
    ELSE 5
  END
`;

const READING_COLUMNS = `
  id,
  user_id,
  TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  time_slot,
  glucose_value,
  created_at,
  updated_at
`;

async function listReadings(userId, { date, sortBy = 'date', order = 'desc', limit } = {}) {
  const params = [userId];
  const conditions = ['user_id = $1'];

  if (date) {
    params.push(date);
    conditions.push(`reading_date = $${params.length}::date`);
  }

  const direction = order === 'asc' ? 'ASC' : 'DESC';
  let orderClause = `reading_date ${direction}, ${SLOT_ORDER_SQL} ASC`;

  if (sortBy === 'slot') {
    orderClause = `${SLOT_ORDER_SQL} ${direction}, reading_date DESC`;
  }

  let limitClause = '';
  if (limit) {
    params.push(limit);
    limitClause = `LIMIT $${params.length}`;
  }

  const sql = `
    SELECT ${READING_COLUMNS}
    FROM glucose_readings
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderClause}, id DESC
    ${limitClause}
  `;

  const result = await db.query(sql, params);
  return result.rows;
}

async function createReading(userId, { reading_date, time_slot, glucose_value }) {
  return db.withTransaction(async (client) => {
    // Lock the user row to serialize concurrent reading mutations for this user.
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const countRes = await client.query(
      `SELECT COUNT(*)::int AS total
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2::date`,
      [userId, reading_date]
    );

    if (countRes.rows[0].total >= MAX_DAILY_READINGS) {
      throw new ApiError(409, 'You can add only 4 readings per day.');
    }

    const slotRes = await client.query(
      `SELECT id
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2::date AND time_slot = $3`,
      [userId, reading_date, time_slot]
    );

    if (slotRes.rowCount > 0) {
      throw new ApiError(409, formatSlotDuplicateError(time_slot));
    }

    try {
      const insertRes = await client.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2::date, $3, $4)
         RETURNING ${READING_COLUMNS}`,
        [userId, reading_date, time_slot, glucose_value]
      );
      return insertRes.rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw new ApiError(409, formatSlotDuplicateError(time_slot));
      }
      throw err;
    }
  });
}

async function updateReading(userId, readingId, { reading_date, time_slot, glucose_value }) {
  return db.withTransaction(async (client) => {
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const existingRes = await client.query(
      'SELECT id, user_id FROM glucose_readings WHERE id = $1',
      [readingId]
    );

    if (existingRes.rowCount === 0) {
      throw new ApiError(404, 'Reading not found.');
    }

    if (existingRes.rows[0].user_id !== userId) {
      throw new ApiError(403, 'You do not have permission to modify this reading.');
    }

    const countRes = await client.query(
      `SELECT COUNT(*)::int AS total
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2::date AND id <> $3`,
      [userId, reading_date, readingId]
    );

    if (countRes.rows[0].total >= MAX_DAILY_READINGS) {
      throw new ApiError(409, 'You can add only 4 readings per day.');
    }

    const slotRes = await client.query(
      `SELECT id
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2::date AND time_slot = $3 AND id <> $4`,
      [userId, reading_date, time_slot, readingId]
    );

    if (slotRes.rowCount > 0) {
      throw new ApiError(409, formatSlotDuplicateError(time_slot));
    }

    try {
      const updateRes = await client.query(
        `UPDATE glucose_readings
         SET reading_date = $1::date,
             time_slot = $2,
             glucose_value = $3,
             updated_at = NOW()
         WHERE id = $4 AND user_id = $5
         RETURNING ${READING_COLUMNS}`,
        [reading_date, time_slot, glucose_value, readingId, userId]
      );
      return updateRes.rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw new ApiError(409, formatSlotDuplicateError(time_slot));
      }
      throw err;
    }
  });
}

async function deleteReading(userId, readingId) {
  const existingRes = await db.query(
    'SELECT id, user_id FROM glucose_readings WHERE id = $1',
    [readingId]
  );

  if (existingRes.rowCount === 0) {
    throw new ApiError(404, 'Reading not found.');
  }

  if (existingRes.rows[0].user_id !== userId) {
    throw new ApiError(403, 'You do not have permission to delete this reading.');
  }

  await db.query(
    'DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2',
    [readingId, userId]
  );
}

module.exports = {
  listReadings,
  createReading,
  updateReading,
  deleteReading,
  SLOT_ORDER_SQL,
  READING_COLUMNS,
};
