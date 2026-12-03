const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a JS Date using local calendar components (YYYY-MM-DD).
 * Avoids UTC shifts from toISOString().
 */
function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's calendar date in YYYY-MM-DD format.
 */
function getTodayDateString() {
  return formatLocalDate(new Date());
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date (e.g., rejects 2026-02-30).
 */
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/**
 * Returns true if dateStr (YYYY-MM-DD) is strictly after today's local date.
 */
function isFutureDate(dateStr, referenceToday = getTodayDateString()) {
  return dateStr > referenceToday;
}

/**
 * Subtracts `days` calendar days from a YYYY-MM-DD string using pure UTC date math.
 */
function subtractDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day - days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns { startDate, endDate } for Month-to-Date ending on `dateStr`.
 */
function getMonthToDateBounds(dateStr) {
  const [year, month] = dateStr.split('-');
  return {
    startDate: `${year}-${month}-01`,
    endDate: dateStr,
  };
}

/**
 * Returns { startDate, endDate, label } for the full calendar month prior to `dateStr`.
 */
function getPreviousMonthBounds(dateStr) {
  const [yearNum, monthNum] = dateStr.split('-').map(Number);
  const prevYear = monthNum === 1 ? yearNum - 1 : yearNum;
  const prevMonth = monthNum === 1 ? 12 : monthNum - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const mm = String(prevMonth).padStart(2, '0');
  const dd = String(lastDay).padStart(2, '0');

  return {
    startDate: `${prevYear}-${mm}-01`,
    endDate: `${prevYear}-${mm}-${dd}`,
  };
}

module.exports = {
  formatLocalDate,
  getTodayDateString,
  isValidDateString,
  isFutureDate,
  subtractDays,
  getMonthToDateBounds,
  getPreviousMonthBounds,
};
