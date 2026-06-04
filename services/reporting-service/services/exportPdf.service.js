/**
 * @file exportPdf.service.js
 * PDF report generation via PDFKit for GET /reports/export?format=pdf.
 *
 * Layout decisions (TZW LTD reports):
 * - A4 page with 50pt margins for print-friendly audits
 * - TZW LTD title + subtitle identifying report type
 * - Gray placeholder box where a corporate logo would be embedded in production
 * - Generation timestamp in header for audit trail
 * - Summary block with key metrics before tabular detail
 * - Monospace-friendly table rows with alternating visual separation via spacing
 */

const PDFDocument = require('pdfkit');
const { buildDashboardSummary } = require('./dashboard.service');
const { buildInventoryReport } = require('./inventory.service');
const { buildInspectionsReport } = require('./inspectionsReport.service');
const { buildComplianceReport } = require('./compliance.service');
const { buildMaintenanceReport } = require('./maintenanceReport.service');

/**
 * @param {import('winston').Logger} logger
 * @param {string} reportType
 * @param {object} query
 * @returns {Promise<object>}
 */
async function loadReportData(logger, reportType, query) {
  switch (reportType) {
    case 'inventory':
      return buildInventoryReport(logger, query);
    case 'inspection':
      return buildInspectionsReport(logger, query);
    case 'compliance':
      return buildComplianceReport(logger);
    case 'maintenance':
      return buildMaintenanceReport(logger, query);
    default:
      return buildDashboardSummary(logger);
  }
}

/**
 * Writes a simple key-value summary section.
 * @param {PDFKit.PDFDocument} doc
 * @param {Record<string, string|number>} lines
 */
function writeSummary(doc, lines) {
  doc.fontSize(11).fillColor('#334155');
  Object.entries(lines).forEach(([label, value]) => {
    doc.text(`${label}: ${value}`);
  });
  doc.moveDown();
}

/**
 * @param {import('winston').Logger} logger
 * @param {string} reportType
 * @param {object} query
 * @returns {Promise<Buffer>}
 */
async function generatePdfBuffer(logger, reportType, query) {
  const data = await loadReportData(logger, reportType, query);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band — company identity for exported audit documents
    doc.fontSize(20).fillColor('#0f172a').text('TZW LTD', { align: 'left' });
    doc.fontSize(12).fillColor('#64748b').text('Fire Extinguisher Management System');
    doc.moveDown(0.5);

    // Logo placeholder — production would embed binary asset here
    doc.rect(50, doc.y, 80, 40).stroke('#cbd5e1');
    doc.fontSize(8).fillColor('#94a3b8').text('LOGO', 75, doc.y - 28);
    doc.moveDown(2);

    doc
      .fontSize(16)
      .fillColor('#0f172a')
      .text(`Report: ${reportType}`, { underline: true });
    doc
      .fontSize(10)
      .fillColor('#64748b')
      .text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown();

    if (reportType === 'compliance' && data.summary) {
      writeSummary(doc, {
        'Total units': data.summary.total,
        Active: data.summary.active,
        Expired: data.summary.expired,
        'Compliance %': data.summary.overallComplianceRatePercent,
      });
      doc.fontSize(12).text('Expired extinguishers (sample)', { underline: true });
      (data.expiredExtinguishers || []).slice(0, 25).forEach((e) => {
        doc.fontSize(9).text(
          `${e.serialNumber} | ${e.building} | ${e.location} | expires ${e.expiryDate}`
        );
      });
    } else if (reportType === 'inventory') {
      writeSummary(doc, {
        Period: data.period,
        'Anchor date': data.anchorDate,
        Total: data.total,
      });
      doc.fontSize(12).text('By status');
      Object.entries(data.byStatus || {}).forEach(([k, v]) => {
        doc.fontSize(9).text(`  ${k}: ${v}`);
      });
    } else if (reportType === 'inspection') {
      writeSummary(doc, { 'Matching records': data.total });
      (data.records || []).slice(0, 30).forEach((r) => {
        doc
          .fontSize(9)
          .text(
            `${r.scheduledDate} | ${r.status} | ext ${r.extinguisherId} | ${r.extinguisher?.building || ''}`
          );
      });
    } else if (reportType === 'maintenance') {
      writeSummary(doc, {
        Records: data.total,
        'Average cost': data.averageCost,
      });
      (data.records || []).slice(0, 30).forEach((r) => {
        doc.fontSize(9).text(`${r.maintenanceDate} | ${r.actionTaken} | cost ${r.cost ?? '—'}`);
      });
    } else {
      writeSummary(doc, {
        Extinguishers: data.totals?.extinguishers,
        Inspections: data.totals?.inspections,
        'Compliance %': data.extinguishers?.complianceRatePercent,
        Expired: data.extinguishers?.expired,
      });
    }

    doc.end();
  });
}

module.exports = { generatePdfBuffer, loadReportData };
