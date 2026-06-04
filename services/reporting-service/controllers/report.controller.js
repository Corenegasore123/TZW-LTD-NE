/**
 * @file report.controller.js
 * HTTP handlers for FEMS reporting routes (aggregation only, no persistence).
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const { buildDashboardSummary } = require('../services/dashboard.service');
const { buildInventoryReport } = require('../services/inventory.service');
const { buildInspectionsReport } = require('../services/inspectionsReport.service');
const { buildComplianceReport } = require('../services/compliance.service');
const { buildMaintenanceReport } = require('../services/maintenanceReport.service');
const { generatePdfBuffer } = require('../services/exportPdf.service');
const { generateCsvString } = require('../services/exportCsv.service');

/**
 * GET /reports/dashboard-summary
 */
async function dashboardSummary(req, res) {
  const data = await buildDashboardSummary(req.app.locals.logger);
  return sendSuccess(res, { message: 'Dashboard summary', data });
}

/**
 * GET /reports/inventory
 */
async function inventoryReport(req, res) {
  const data = await buildInventoryReport(req.app.locals.logger, req.query);
  return sendSuccess(res, { message: 'Inventory report', data });
}

/**
 * GET /reports/inspections
 */
async function inspectionsReport(req, res) {
  const data = await buildInspectionsReport(req.app.locals.logger, req.query);
  return sendSuccess(res, { message: 'Inspections report', data });
}

/**
 * GET /reports/compliance
 */
async function complianceReport(req, res) {
  const data = await buildComplianceReport(req.app.locals.logger);
  return sendSuccess(res, { message: 'Compliance report', data });
}

/**
 * GET /reports/maintenance
 */
async function maintenanceReport(req, res) {
  const data = await buildMaintenanceReport(req.app.locals.logger, req.query);
  return sendSuccess(res, { message: 'Maintenance report', data });
}

/**
 * GET /reports/export — streams PDF or CSV file download.
 */
async function exportReport(req, res) {
  const { type, format, ...query } = req.query;
  const reportType = type === 'dashboard' ? 'dashboard' : type;
  const stamp = new Date().toISOString().slice(0, 10);
  const baseName = `tzw-ltd-${reportType}-${stamp}`;

  if (format === 'pdf') {
    const buffer = await generatePdfBuffer(req.app.locals.logger, reportType, query);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}.pdf"`);
    return res.send(buffer);
  }

  const csv = await generateCsvString(req.app.locals.logger, reportType, query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${baseName}.csv"`);
  return res.send(csv);
}

module.exports = {
  dashboardSummary,
  inventoryReport,
  inspectionsReport,
  complianceReport,
  maintenanceReport,
  exportReport,
};
