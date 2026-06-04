/**
 * @file maintenance.routes.js
 * Maintenance logs and customer appointments (mounted at /maintenance).
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles } = require('@tzw-ltd/shared');
const controller = require('../controllers/maintenance.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { internalOnly } = require('../middleware/internalOnly');
const {
  listMaintenanceQuerySchema,
  createMaintenanceBodySchema,
  createAppointmentBodySchema,
  maintenanceIdParamSchema,
  extinguisherIdParamSchema,
} = require('../validations/maintenance.validation');

const router = express.Router();

/**
 * @openapi
 * /maintenance/internal/all:
 *   get:
 *     summary: Export all maintenance logs (internal mesh only)
 *     tags: [Maintenance Internal]
 */
router.get('/internal/all', internalOnly(), asyncHandler(controller.listInternalAll));

/**
 * @openapi
 * /maintenance/appointments:
 *   post:
 *     summary: Customer maintenance appointment request
 *     tags: [Maintenance]
 *     security: [{ GatewayHeaders: [] }]
 */
router.post(
  '/appointments',
  gatewayAuth(),
  roleGuard([roles.USER, roles.ADMIN]),
  validate(createAppointmentBodySchema, 'body'),
  asyncHandler(controller.createAppointment)
);

/**
 * @openapi
 * /maintenance/eligible-equipment:
 *   get:
 *     summary: Assigned inspected extinguishers eligible for maintenance requests
 *     tags: [Maintenance]
 */
router.get(
  '/eligible-equipment',
  gatewayAuth(),
  roleGuard([roles.USER]),
  asyncHandler(controller.listEligibleEquipment)
);

/**
 * @openapi
 * /maintenance/extinguisher/{extinguisherId}:
 *   get:
 *     summary: Maintenance history for one extinguisher
 *     tags: [Maintenance]
 */
router.get(
  '/extinguisher/:extinguisherId',
  gatewayAuth(),
  validate(extinguisherIdParamSchema, 'params'),
  asyncHandler(controller.listByExtinguisher)
);

/**
 * @openapi
 * /maintenance:
 *   get:
 *     summary: Paginated maintenance records
 *     tags: [Maintenance]
 *   post:
 *     summary: Log completed maintenance (Inspector)
 *     tags: [Maintenance]
 */
router.get(
  '/',
  gatewayAuth(),
  validate(listMaintenanceQuerySchema, 'query'),
  asyncHandler(controller.list)
);

router.post(
  '/',
  gatewayAuth(),
  roleGuard([roles.INSPECTOR, roles.ADMIN]),
  validate(createMaintenanceBodySchema, 'body'),
  asyncHandler(controller.createLog)
);

/**
 * @openapi
 * /maintenance/{id}:
 *   get:
 *     summary: Get maintenance record by id
 *     tags: [Maintenance]
 */
router.get(
  '/:id',
  gatewayAuth(),
  validate(maintenanceIdParamSchema, 'params'),
  asyncHandler(controller.getById)
);

module.exports = router;
