/**
 * @file groupBy.js
 * Lightweight aggregation helpers for inventory and compliance breakdowns.
 */

/**
 * Increments a counter map entry for `key` (uses 'unknown' when falsy).
 *
 * @param {Record<string, number>} map
 * @param {string|undefined|null} key
 */
function increment(map, key) {
  const k = key ? String(key) : 'unknown';
  map[k] = (map[k] || 0) + 1;
}

/**
 * @param {object[]} items
 * @param {(item: object) => string} keyFn
 * @returns {Record<string, number>}
 */
function countBy(items, keyFn) {
  const map = {};
  for (const item of items) {
    increment(map, keyFn(item));
  }
  return map;
}

module.exports = { increment, countBy };
