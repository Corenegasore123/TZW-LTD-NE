/**
 * @file compliance.service.js
 * GET /reports/compliance — expiry buckets and per-building compliance rates.
 */

const { fetchAllExtinguishers } = require('../clients/upstream.client');
const { daysUntil } = require('../utils/dateHelpers');

/**
 * @param {object[]} extinguishers
 * @param {number} minDays inclusive
 * @param {number} maxDays inclusive
 */
function bucketExpiring(extinguishers, minDays, maxDays) {
  return extinguishers.filter((e) => {
    const days = daysUntil(e.expiryDate);
    return days >= minDays && days <= maxDays;
  });
}

/**
 * @param {import('winston').Logger} logger
 */
async function buildComplianceReport(logger) {
  const extinguishers = await fetchAllExtinguishers(logger);

  const expired = extinguishers.filter(
    (e) => e.status === 'expired' || daysUntil(e.expiryDate) < 0
  );

  const expiring30 = bucketExpiring(extinguishers, 0, 30);
  const expiring60 = bucketExpiring(extinguishers, 31, 60);
  const expiring90 = bucketExpiring(extinguishers, 61, 90);

  const buildingStats = {};
  for (const e of extinguishers) {
    const building = e.building || 'unknown';
    if (!buildingStats[building]) {
      buildingStats[building] = { total: 0, active: 0 };
    }
    buildingStats[building].total += 1;
    if (e.status === 'active') buildingStats[building].active += 1;
  }

  const complianceByBuilding = Object.entries(buildingStats).map(([building, stats]) => ({
    building,
    total: stats.total,
    active: stats.active,
    complianceRatePercent:
      stats.total > 0 ? Math.round((stats.active / stats.total) * 1000) / 10 : 0,
  }));

  const total = extinguishers.length;
  const active = extinguishers.filter((e) => e.status === 'active').length;

  return {
    summary: {
      total,
      active,
      expired: expired.length,
      overallComplianceRatePercent:
        total > 0 ? Math.round((active / total) * 1000) / 10 : 0,
    },
    expiredExtinguishers: expired.map((e) => ({
      id: e.id,
      serialNumber: e.serialNumber,
      building: e.building,
      location: e.location,
      expiryDate: e.expiryDate,
      status: e.status,
    })),
    expiringBuckets: {
      within30Days: expiring30.length,
      within60Days: expiring60.length,
      within90Days: expiring90.length,
      items30: expiring30,
      items60: expiring60,
      items90: expiring90,
    },
    complianceByBuilding,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildComplianceReport };
