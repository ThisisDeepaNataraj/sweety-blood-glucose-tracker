const db = require('../config/db');
const {
  getMonthToDateBounds,
  getPreviousMonthBounds,
} = require('../utils/dateUtils');
const { SLOT_ORDER_SQL, READING_COLUMNS } = require('./readingService');

async function getAggregateStats(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       MAX(glucose_value)::int AS highest,
       MIN(glucose_value)::int AS lowest,
       ROUND(AVG(glucose_value)::numeric, 1) AS average,
       COUNT(*)::int AS total_readings
     FROM glucose_readings
     WHERE user_id = $1
       AND reading_date >= $2::date
       AND reading_date <= $3::date`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];
  return {
    highest: row.highest !== null ? Number(row.highest) : null,
    lowest: row.lowest !== null ? Number(row.lowest) : null,
    average: row.average !== null ? Number(row.average) : null,
    totalReadings: Number(row.total_readings) || 0,
  };
}

async function getDailyReport(userId, dateStr) {
  const [stats, readingsResult] = await Promise.all([
    getAggregateStats(userId, dateStr, dateStr),
    db.query(
      `SELECT ${READING_COLUMNS}
       FROM glucose_readings
       WHERE user_id = $1 AND reading_date = $2::date
       ORDER BY ${SLOT_ORDER_SQL} ASC`,
      [userId, dateStr]
    ),
  ]);

  return {
    date: dateStr,
    ...stats,
    readings: readingsResult.rows,
  };
}

async function getMonthToDateReport(userId, dateStr) {
  const { startDate, endDate } = getMonthToDateBounds(dateStr);
  const stats = await getAggregateStats(userId, startDate, endDate);

  return {
    startDate,
    endDate,
    ...stats,
  };
}

async function getPreviousMonthReport(userId, dateStr) {
  const { startDate, endDate } = getPreviousMonthBounds(dateStr);
  const stats = await getAggregateStats(userId, startDate, endDate);

  return {
    startDate,
    endDate,
    ...stats,
  };
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
};
