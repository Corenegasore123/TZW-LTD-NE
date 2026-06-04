/**
 * @file exportCsv.service.js
 * CSV export — human-readable columns only (no internal UUIDs).
 */

const { format } = require('fast-csv');
const { loadReportData } = require('./exportPdf.service');

/**
 * @param {string} reportType
 * @param {object} data
 * @returns {object[]}
 */
function rowsForReport(reportType, data) {
  if (reportType === 'inventory') {
    if (Array.isArray(data.displayRecords) && data.displayRecords.length) {
      return data.displayRecords;
    }
    const rows = [];
    Object.entries(data.byStatus || {}).forEach(([status, count]) => {
      rows.push({ category: 'Status', label: status, count });
    });
    Object.entries(data.byType || {}).forEach(([type, count]) => {
      rows.push({ category: 'Type', label: type, count });
    });
    return rows;
  }

  if (reportType === 'inspection') {
    return data.displayRecords || [];
  }

  if (reportType === 'compliance') {
    const rows = (data.expiredExtinguishers || []).map((e) => ({
      serialNumber: e.serialNumber,
      building: e.building,
      location: e.location,
      expiryDate: e.expiryDate,
      status: e.status,
    }));
    rows.push({
      serialNumber: 'SUMMARY',
      building: '',
      location: '',
      expiryDate: '',
      status: `Expired: ${data.summary?.expired ?? 0} | Compliance: ${data.summary?.overallComplianceRatePercent ?? 0}%`,
    });
    return rows;
  }

  if (reportType === 'maintenance') {
    return data.displayRecords || [];
  }

  return [
    {
      extinguishers: data.totals?.extinguishers,
      inspections: data.totals?.inspections,
      compliancePercent: data.extinguishers?.complianceRatePercent,
      expired: data.extinguishers?.expired,
    },
  ];
}

/**
 * @param {import('winston').Logger} logger
 * @param {string} reportType
 * @param {object} query
 * @returns {Promise<string>}
 */
async function generateCsvString(logger, reportType, query) {
  const data = await loadReportData(logger, reportType, query);
  const rows = rowsForReport(reportType, data);

  return new Promise((resolve, reject) => {
    const chunks = [];
    const stream = format({ headers: true });

    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    stream.on('error', reject);

    rows.forEach((row) => stream.write(row));
    stream.end();
  });
}

module.exports = { generateCsvString, rowsForReport };
