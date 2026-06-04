/**
 * @file pdfLayout.js
 * Shared PDFKit layout helpers for branded TZW LTD exports.
 */

const BRAND = {
  primary: '#0f3460',
  accent: '#e63946',
  text: '#0f172a',
  muted: '#64748b',
  line: '#e2e8f0',
  tableHead: '#f1f5f9',
};

/**
 * @param {PDFKit.PDFDocument} doc
 * @param {string} reportTitle
 */
function writeReportHeader(doc, reportTitle) {
  const headerH = 72;
  doc.rect(0, 0, doc.page.width, headerH).fill(BRAND.primary);
  doc.fillColor('#ffffff').fontSize(18).text('TZW LTD', 50, 18);
  doc.fontSize(10).text('Fire Extinguisher Management System', 50, 40);
  doc.fontSize(11).text(reportTitle, 50, 54);
  doc.fillColor(BRAND.text);
  doc.y = headerH + 14;
  doc.fontSize(9).fillColor(BRAND.muted).text(`Generated ${new Date().toLocaleString()}`, 50);
  doc.moveDown(1.2);
}

/**
 * @param {PDFKit.PDFDocument} doc
 * @param {Record<string, string|number>} lines
 */
function writeMetricBlock(doc, lines) {
  doc.fontSize(11).fillColor(BRAND.text);
  Object.entries(lines).forEach(([label, value]) => {
    doc.text(`${label}: ${value}`, { continued: false });
  });
  doc.moveDown(0.8);
}

/**
 * @param {PDFKit.PDFDocument} doc
 * @param {string} title
 * @param {string[]} headers
 * @param {string[][]} rows
 * @param {object} [opts]
 */
function writeDataTable(doc, title, headers, rows, opts = {}) {
  const maxRows = opts.maxRows ?? 40;
  const colWidth = opts.colWidth ?? Math.min(90, (doc.page.width - 100) / headers.length);

  doc.fontSize(12).fillColor(BRAND.primary).text(title, { underline: true });
  doc.moveDown(0.4);

  const startX = 50;
  let y = doc.y;

  doc.fontSize(8).fillColor(BRAND.text);
  headers.forEach((h, i) => {
    doc.rect(startX + i * colWidth, y, colWidth, 18).fillAndStroke(BRAND.tableHead, BRAND.line);
    doc.fillColor(BRAND.text).text(h, startX + i * colWidth + 4, y + 5, {
      width: colWidth - 8,
      ellipsis: true,
    });
  });
  y += 18;

  rows.slice(0, maxRows).forEach((row, rowIdx) => {
    if (y > doc.page.height - 80) {
      doc.addPage();
      y = 50;
    }
    const fill = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
    row.forEach((cell, i) => {
      doc.rect(startX + i * colWidth, y, colWidth, 16).fillAndStroke(fill, BRAND.line);
      doc.fillColor(BRAND.text).text(String(cell ?? '—'), startX + i * colWidth + 4, y + 4, {
        width: colWidth - 8,
        ellipsis: true,
      });
    });
    y += 16;
  });

  doc.y = y + 12;
  if (rows.length > maxRows) {
    doc.fontSize(8).fillColor(BRAND.muted).text(`… and ${rows.length - maxRows} more rows (see CSV export).`);
    doc.moveDown();
  }
}

module.exports = {
  BRAND,
  writeReportHeader,
  writeMetricBlock,
  writeDataTable,
};
