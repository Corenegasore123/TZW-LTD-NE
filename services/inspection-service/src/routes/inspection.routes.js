/**
 * @file inspection.routes.js
 * Inspection scheduling and completion API (mounted at /inspections).
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles } = require('@tzw-ltd/shared');
const controller = require('../controllers/inspection.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { internalOnly } = require('../middleware/internalOnly');
const {
  listInspectionsQuerySchema,
  createInspectionBodySchema,
  updateInspectionBodySchema,
  completeInspectionBodySchema,
  inspectionIdParamSchema,
  extinguisherIdParamSchema,
} = require('../validations/inspection.validation');

const router = express.Router();

/**
 * @openapi
 * /inspections/internal/all:
 *   get:
 *     summary: Export all inspections (internal mesh only)
 *     tags: [Inspections Internal]
 *     responses:
 *       200:
 *         description: Full inspection list for reporting-service
 */
router.get('/internal/all', internalOnly(), asyncHandler(controller.listInternalAll));

/**
 * @openapi
 * /inspections/pending:
 *   get:
 *     summary: List overdue scheduled inspections
 *     tags: [Inspections]
 *     security: [{ GatewayHeaders: [] }]
 *     responses:
 *       200:
 *         description: Pending/overdue rows
 */
router.get('/pending', gatewayAuth(), asyncHandler(controller.listPending));

/**
 * Extinguishers linked to the caller's field assignments (inspector) or full fleet (admin).
 * GET /inspections/assigned-equipment
 */
router.get(
  '/assigned-equipment',
  gatewayAuth(),
  roleGuard([roles.ADMIN, roles.INSPECTOR]),
  asyncHandler(controller.listAssignedEquipment)
);

/**
 * @openapi
 * /inspections/extinguisher/{extinguisherId}:
 *   get:
 *     summary: Inspection history for one extinguisher
 *     tags: [Inspections]
 *     security: [{ GatewayHeaders: [] }]
 */
router.get(
  '/extinguisher/:extinguisherId',
  gatewayAuth(),
  validate(extinguisherIdParamSchema, 'params'),
  asyncHandler(controller.listByExtinguisher)
);

/**
 * @openapi
 * /inspections:
 *   get:
 *     summary: Paginated inspection list
 *     tags: [Inspections]
 *     security: [{ GatewayHeaders: [] }]
 *   post:
 *     summary: Schedule a new inspection and assign inspector (Admin only)
 *     tags: [Inspections]
 *     security: [{ GatewayHeaders: [] }]
 */
router.get(
  '/',
  gatewayAuth(),
  validate(listInspectionsQuerySchema, 'query'),
  asyncHandler(controller.list)
);

router.post(
  '/',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(createInspectionBodySchema, 'body'),
  asyncHandler(controller.create)
);

/**
 * @openapi
 * /inspections/{id}/complete:
 *   post:
 *     summary: Complete inspection and sync extinguisher-service
 *     tags: [Inspections]
 *     security: [{ GatewayHeaders: [] }]
 */
router.post(
  '/:id/complete',
  gatewayAuth(),
  roleGuard([roles.ADMIN, roles.INSPECTOR]),
  validate(inspectionIdParamSchema, 'params'),
  validate(completeInspectionBodySchema, 'body'),
  asyncHandler(controller.complete)
);

/**
 * @openapi
 * /inspections/{id}:
 *   get:
 *     summary: Get inspection by id
 *     tags: [Inspections]
 *   put:
 *     summary: Update scheduled inspection
 *     tags: [Inspections]
 *   delete:
 *     summary: Cancel/delete inspection (Admin)
 *     tags: [Inspections]
 */
router.get(
  '/:id',
  gatewayAuth(),
  validate(inspectionIdParamSchema, 'params'),
  asyncHandler(controller.getById)
);

router.put(
  '/:id',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(inspectionIdParamSchema, 'params'),
  validate(updateInspectionBodySchema, 'body'),
  asyncHandler(controller.update)
);

router.delete(
  '/:id',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(inspectionIdParamSchema, 'params'),
  asyncHandler(controller.remove)
);

module.exports = router;
