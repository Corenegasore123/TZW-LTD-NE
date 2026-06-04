/**
 * @file dateHelpers.js
 * Date parsing and range helpers for report query filters.
 */

/**
 * @param {string|Date|undefined} value
 * @returns {Date|null}
 */
function parseDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * @param {Date} date
 * @returns {string} YYYY-MM-DD
 */
function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Returns true when `date` falls on the same calendar day as `anchor`.
 * @param {Date} date
 * @param {Date} anchor
 */
function isSameDay(date, anchor) {
  return toDateKey(date) === toDateKey(anchor);
}

/**
 * Returns true when `date` is in the same calendar month as `anchor`.
 * @param {Date} date
 * @param {Date} anchor
 */
function isSameMonth(date, anchor) {
  return date.getFullYear() === anchor.getFullYear() && date.getMonth() === anchor.getMonth();
}

/**
 * Returns true when `date` is in the same calendar year as `anchor`.
 * @param {Date} date
 * @param {Date} anchor
 */
function isSameYear(date, anchor) {
  return date.getFullYear() === anchor.getFullYear();
}

/**
 * Days from today until `expiryDate` (negative if already past).
 * @param {string|Date} expiryDate
 * @returns {number}
 */
function daysUntil(expiryDate) {
  const end = parseDate(expiryDate);
  if (!end) return Infinity;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.ceil((end - today) / (24 * 60 * 60 * 1000));
}

/**
 * @param {string|Date} dateValue
 * @param {Date} start
 * @param {Date} end
 * @returns {boolean}
 */
function isInRange(dateValue, start, end) {
  const d = parseDate(dateValue);
  if (!d) return false;
  return d >= start && d <= end;
}

module.exports = {
  parseDate,
  toDateKey,
  isSameDay,
  isSameMonth,
  isSameYear,
  daysUntil,
  isInRange,
};
