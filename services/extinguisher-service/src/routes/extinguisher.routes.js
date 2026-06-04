/**
 * @file extinguisher.routes.js
 * Express router for extinguisher CRUD and reporting helper endpoints.
 *
 * Route map (gateway strips /api → service receives /extinguishers/*):
 *   GET    /extinguishers/internal/all  — internalOnly (reporting-service)
 *   GET    /extinguishers/expired         — gatewayAuth, all roles
 *   GET    /extinguishers/expiring-soon   — gatewayAuth, all roles
 *   GET    /extinguishers                 — gatewayAuth, paginated list
 *   POST   /extinguishers                 — gatewayAuth, ADMIN only
 *   POST   /extinguishers/:id/assign-customer — gatewayAuth, ADMIN (link unit to end-user)
 *   GET    /extinguishers/:id             — gatewayAuth
 *   PUT    /extinguishers/:id             — gatewayAuth, ADMIN only
 *   PUT    /extinguishers/:id/compliance  — internalOnly (inspection-service)
 *   DELETE /extinguishers/:id             — gatewayAuth, ADMIN
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles } = require('@tzw-ltd/shared');
const controller = require('../controllers/extinguisher.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { internalOnly } = require('../middleware/internalOnly');
const {
  createExtinguisherBodySchema,
  updateExtinguisherBodySchema,
  complianceUpdateBodySchema,
  assignCustomerBodySchema,
  listExtinguishersQuerySchema,
  extinguisherIdParamSchema,
} = require('../validations/extinguisher.validation');

const router = express.Router();

/** Only administrators register company assets (inspectors execute field work only). */
const ADMIN_WRITE = [roles.ADMIN];

/**
 * Internal dump for reporting-service — must be registered before /:id.
 * GET /extinguishers/internal/all
 */
router.get(
  '/internal/all',
  internalOnly(),
  asyncHandler(controller.listInternalAll)
);

/**
 * Expired units — spec: status = expired OR expiryDate < today.
 * GET /extinguishers/expired
 */
router.get(
  '/expired',
  gatewayAuth(),
  validate(listExtinguishersQuerySchema, 'query'),
  asyncHandler(controller.listExpired)
);

/**
 * Units expiring within 30 days (configurable via EXPIRING_SOON_DAYS).
 * GET /extinguishers/expiring-soon
 */
router.get(
  '/expiring-soon',
  gatewayAuth(),
  validate(listExtinguishersQuerySchema, 'query'),
  asyncHandler(controller.listExpiringSoon)
);

/**
 * Paginated directory with filters (customers see only their assigned units).
 * GET /extinguishers
 */
router.get(
  '/',
  gatewayAuth(),
  validate(listExtinguishersQuerySchema, 'query'),
  asyncHandler(controller.list)
);

/**
 * Register new extinguisher or warehouse SKU.
 * POST /extinguishers
 */
router.post(
  '/',
  gatewayAuth(),
  roleGuard(ADMIN_WRITE),
  validate(createExtinguisherBodySchema, 'body'),
  asyncHandler(controller.create)
);

/**
 * Assign (or unassign) an extinguisher to an end-user account.
 * POST /extinguishers/:id/assign-customer
 */
router.post(
  '/:id/assign-customer',
  gatewayAuth(),
  roleGuard(ADMIN_WRITE),
  validate(extinguisherIdParamSchema, 'params'),
  validate(assignCustomerBodySchema, 'body'),
  asyncHandler(controller.assignCustomer)
);

/**
 * Internal compliance sync after inspection completion (inspection-service only).
 * PUT /extinguishers/:id/compliance
 */
router.put(
  '/:id/compliance',
  internalOnly(),
  validate(extinguisherIdParamSchema, 'params'),
  validate(complianceUpdateBodySchema, 'body'),
  asyncHandler(controller.updateCompliance)
);

/**
 * Single extinguisher by UUID.
 * GET /extinguishers/:id
 */
router.get(
  '/:id',
  gatewayAuth(),
  validate(extinguisherIdParamSchema, 'params'),
  asyncHandler(controller.getById)
);

/**
 * Update fields — auto-logic recalculates status and nextInspectionDate.
 * PUT /extinguishers/:id
 */
router.put(
  '/:id',
  gatewayAuth(),
  roleGuard(ADMIN_WRITE),
  validate(extinguisherIdParamSchema, 'params'),
  validate(updateExtinguisherBodySchema, 'body'),
  asyncHandler(controller.update)
);

/**
 * Soft-delete (paranoid). Admin only.
 * DELETE /extinguishers/:id
 */
router.delete(
  '/:id',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(extinguisherIdParamSchema, 'params'),
  asyncHandler(controller.remove)
);

module.exports = router;
