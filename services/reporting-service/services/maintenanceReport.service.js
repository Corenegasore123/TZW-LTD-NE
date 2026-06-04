/**
 * @file maintenanceReport.service.js
 * GET /reports/maintenance — maintenance history with readable equipment and staff names.
 */

const {
  fetchAllMaintenance,
  fetchAllExtinguishers,
  fetchAllProfiles,
} = require('../clients/upstream.client');
const { parseDate, isInRange } = require('../utils/dateHelpers');
const {
  buildExtinguisherMap,
  buildProfileMap,
  toMaintenanceDisplayRow,
} = require('../utils/enrichment');

/**
 * @param {import('winston').Logger} logger
 * @param {{ startDate?: string, endDate?: string }} query
 */
async function buildMaintenanceReport(logger, query) {
  const [maintenance, extinguishers, profiles] = await Promise.all([
    fetchAllMaintenance(logger),
    fetchAllExtinguishers(logger),
    fetchAllProfiles(logger),
  ]);

  const extinguisherMap = buildExtinguisherMap(extinguishers);
  const profileMap = buildProfileMap(profiles);

  const start = parseDate(query.startDate);
  const end = parseDate(query.endDate);

  const filtered = maintenance.filter((m) => {
    if (!start || !end) return true;
    const d = parseDate(m.maintenanceDate || m.createdAt);
    return d && isInRange(d, start, end);
  });

  const costValues = filtered
    .map((m) => Number(m.cost))
    .filter((n) => Number.isFinite(n) && n >= 0);

  const averageCost =
    costValues.length > 0
      ? Math.round((costValues.reduce((a, b) => a + b, 0) / costValues.length) * 100) / 100
      : 0;

  const countBySerial = {};
  for (const m of filtered) {
    const ext = extinguisherMap.get(String(m.extinguisherId));
    const key = ext?.serialNumber || 'Unknown unit';
    countBySerial[key] = (countBySerial[key] || 0) + 1;
  }

  const mostMaintained = Object.entries(countBySerial)
    .map(([serialNumber, count]) => ({ serialNumber, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const displayRecords = filtered.map((m) =>
    toMaintenanceDisplayRow(m, extinguisherMap, profileMap)
  );

  return {
    total: displayRecords.length,
    filters: {
      startDate: query.startDate || null,
      endDate: query.endDate || null,
    },
    averageCost,
    mostMaintained,
    displayRecords,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildMaintenanceReport };
