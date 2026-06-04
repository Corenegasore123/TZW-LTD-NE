/**
 * @file inventory.service.js
 * GET /reports/inventory — groups extinguisher inventory by type, size, status, location.
 */

const { fetchAllExtinguishers } = require('../clients/upstream.client');
const { countBy } = require('../utils/groupBy');
const { toInventoryDisplayRow } = require('../utils/enrichment');
const {
  parseDate,
  isSameDay,
  isSameMonth,
  isSameYear,
} = require('../utils/dateHelpers');

/**
 * Filters extinguishers by installation date relative to `period` and anchor `date`.
 *
 * @param {object[]} extinguishers
 * @param {string} period - daily | monthly | yearly
 * @param {Date} anchor
 */
function filterByPeriod(extinguishers, period, anchor) {
  if (!period || period === 'all') return extinguishers;
  return extinguishers.filter((e) => {
    const installed = parseDate(e.installationDate || e.createdAt);
    if (!installed) return false;
    if (period === 'daily') return isSameDay(installed, anchor);
    if (period === 'monthly') return isSameMonth(installed, anchor);
    if (period === 'yearly') return isSameYear(installed, anchor);
    return true;
  });
}

/**
 * @param {import('winston').Logger} logger
 * @param {{ period?: string, date?: string }} query
 */
async function buildInventoryReport(logger, query) {
  const period = query.period || 'all';
  const anchor = parseDate(query.date) || new Date();

  const all = await fetchAllExtinguishers(logger);
  const filtered = filterByPeriod(all, period, anchor);

  return {
    period,
    anchorDate: anchor.toISOString().slice(0, 10),
    total: filtered.length,
    byType: countBy(filtered, (e) => e.type),
    bySize: countBy(filtered, (e) => e.size),
    byStatus: countBy(filtered, (e) => e.status),
    byLocation: countBy(filtered, (e) => `${e.building || 'unknown'} / ${e.location || 'unknown'}`),
    displayRecords: filtered.slice(0, 200).map(toInventoryDisplayRow),
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildInventoryReport };
