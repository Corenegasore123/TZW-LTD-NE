/**
 * @file inspectionsReport.service.js
 * GET /reports/inspections — filtered inspections with human-readable context.
 */

const {
  fetchAllInspections,
  fetchAllExtinguishers,
  fetchAllProfiles,
} = require('../clients/upstream.client');
const { parseDate, isInRange } = require('../utils/dateHelpers');
const {
  buildExtinguisherMap,
  buildProfileMap,
  toInspectionDisplayRow,
} = require('../utils/enrichment');

/**
 * @param {import('winston').Logger} logger
 * @param {{ startDate?: string, endDate?: string, status?: string }} query
 */
async function buildInspectionsReport(logger, query) {
  const [inspections, extinguishers, profiles] = await Promise.all([
    fetchAllInspections(logger),
    fetchAllExtinguishers(logger),
    fetchAllProfiles(logger),
  ]);

  const extinguisherMap = buildExtinguisherMap(extinguishers);
  const profileMap = buildProfileMap(profiles);

  const start = parseDate(query.startDate);
  const end = parseDate(query.endDate);
  const statusFilter = query.status ? String(query.status).toLowerCase() : null;

  const filtered = inspections.filter((insp) => {
    if (statusFilter && String(insp.status).toLowerCase() !== statusFilter) {
      return false;
    }
    if (start && end) {
      const scheduled = parseDate(insp.scheduledDate);
      if (!scheduled || !isInRange(scheduled, start, end)) return false;
    }
    return true;
  });

  const displayRecords = filtered.map((insp) =>
    toInspectionDisplayRow(insp, extinguisherMap, profileMap)
  );

  return {
    total: displayRecords.length,
    filters: {
      startDate: query.startDate || null,
      endDate: query.endDate || null,
      status: query.status || null,
    },
    displayRecords,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildInspectionsReport };
