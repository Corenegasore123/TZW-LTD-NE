/**
 * @file dashboard.service.js
 * Builds GET /reports/dashboard-summary payload from upstream HTTP aggregates.
 */

const { fetchAllUpstreamData } = require('../clients/upstream.client');
const { countBy } = require('../utils/groupBy');
const { daysUntil, parseDate } = require('../utils/dateHelpers');

/**
 * @param {import('winston').Logger} logger
 * @returns {Promise<object>}
 */
async function buildDashboardSummary(logger) {
  const { extinguishers, inspections, maintenance } = await fetchAllUpstreamData(logger);

  const totalExtinguishers = extinguishers.length;
  const byStatus = countBy(extinguishers, (e) => e.status);
  const byType = countBy(extinguishers, (e) => e.type);

  const expiredCount = extinguishers.filter(
    (e) => e.status === 'expired' || daysUntil(e.expiryDate) < 0
  ).length;

  const expiringWithin30 = extinguishers.filter((e) => {
    const days = daysUntil(e.expiryDate);
    return days >= 0 && days <= 30;
  }).length;

  const activeCount = extinguishers.filter((e) => e.status === 'active').length;
  const complianceRate =
    totalExtinguishers > 0 ? Math.round((activeCount / totalExtinguishers) * 1000) / 10 : 0;

  const inspectionCounts = {
    scheduled: inspections.filter((i) => i.status === 'scheduled').length,
    completed: inspections.filter((i) => i.status === 'completed').length,
    overdue: inspections.filter((i) => i.status === 'overdue').length,
    cancelled: inspections.filter((i) => i.status === 'cancelled').length,
  };

  const lastMaintenanceActivities = [...maintenance]
    .sort((a, b) => {
      const da = parseDate(b.maintenanceDate || b.createdAt)?.getTime() || 0;
      const db = parseDate(a.maintenanceDate || a.createdAt)?.getTime() || 0;
      return da - db;
    })
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      extinguisherId: m.extinguisherId,
      maintenanceDate: m.maintenanceDate,
      actionTaken: m.actionTaken,
      status: m.status,
      cost: m.cost,
    }));

  return {
    totals: {
      extinguishers: totalExtinguishers,
      inspections: inspections.length,
      maintenance: maintenance.length,
    },
    extinguishers: {
      byStatus,
      byType,
      expired: expiredCount,
      expiringWithin30Days: expiringWithin30,
      active: activeCount,
      complianceRatePercent: complianceRate,
    },
    inspections: inspectionCounts,
    lastMaintenanceActivities,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildDashboardSummary };
