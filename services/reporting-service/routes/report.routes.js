/**
 * @file report.routes.js
 * Reporting API routes — mounted at `/reports` (gateway: `/api/reports/*`).
 *
 * All routes require gateway identity headers via gatewayAuth and staff roles.
 * Data is aggregated over HTTP from extinguisher-service and inspection-service only.
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles } = require('@tzw-ltd/shared');
const { asyncHandler } = require('../utils/asyncHandler');
const controller = require('../controllers/report.controller');
const {
  validate,
  inventoryQuerySchema,
  dateRangeSchema,
  exportQuerySchema,
} = require('../validators/report.validation');

const router = express.Router();

/** Trust gateway-forwarded user context on every reporting endpoint. */
router.use(gatewayAuth());

/** Admin and inspectors may run operational reports. */
const staffOnly = roleGuard(roles.STAFF_ROLES);

/**
 * @openapi
 * /reports/dashboard-summary:
 *   get:
 *     summary: Aggregated dashboard KPIs
 *     tags: [Reports]
 *     security:
 *       - gatewayHeaders: []
 *     responses:
 *       200:
 *         description: Dashboard summary envelope
 */
router.get('/dashboard-summary', staffOnly, asyncHandler(controller.dashboardSummary));

/**
 * @openapi
 * /reports/inventory:
 *   get:
 *     summary: Inventory breakdown by type, size, status, location
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, monthly, yearly]
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 */
router.get(
  '/inventory',
  staffOnly,
  validate(inventoryQuerySchema),
  asyncHandler(controller.inventoryReport)
);

/**
 * @openapi
 * /reports/inspections:
 *   get:
 *     summary: Filtered inspections with extinguisher context
 *     tags: [Reports]
 */
router.get(
  '/inspections',
  staffOnly,
  validate(dateRangeSchema),
  asyncHandler(controller.inspectionsReport)
);

/**
 * @openapi
 * /reports/compliance:
 *   get:
 *     summary: Expiry buckets and per-building compliance
 *     tags: [Reports]
 */
router.get('/compliance', staffOnly, asyncHandler(controller.complianceReport));

/**
 * @openapi
 * /reports/maintenance:
 *   get:
 *     summary: Maintenance history and cost analytics
 *     tags: [Reports]
 */
router.get(
  '/maintenance',
  staffOnly,
  validate(dateRangeSchema),
  asyncHandler(controller.maintenanceReport)
);

/**
 * @openapi
 * /reports/export:
 *   get:
 *     summary: Download report as PDF or CSV
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [inventory, inspection, compliance, maintenance]
 *       - in: query
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pdf, csv]
 */
router.get(
  '/export',
  staffOnly,
  validate(exportQuerySchema),
  asyncHandler(controller.exportReport)
);

module.exports = router;
