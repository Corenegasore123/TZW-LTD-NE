/**
 * @file user.routes.js
 * Express router mounting all user profile HTTP endpoints.
 *
 * Route map:
 *   GET    /users            — ADMIN, paginated list
 *   GET    /users/me         — authenticated user (x-user-id)
 *   GET    /users/:id        — ADMIN or self
 *   PUT    /users/:id        — ADMIN or self
 *   DELETE /users/:id        — ADMIN permanent delete
 *   POST   /users/internal   — no JWT; internal network only
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles } = require('@tzw-ltd/shared');
const controller = require('../controllers/user.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { selfOrAdmin } = require('../middleware/selfOrAdmin');
const { internalOnly } = require('../middleware/internalOnly');
const {
  listUsersQuerySchema,
  createInternalBodySchema,
  updateUserBodySchema,
  userIdParamSchema,
} = require('../validations/user.validation');

const router = express.Router();

/**
 * Internal profile bootstrap — must be registered BEFORE /:id to avoid param capture.
 * POST /users/internal
 */
router.post(
  '/internal',
  internalOnly(),
  validate(createInternalBodySchema, 'body'),
  asyncHandler(controller.createInternal)
);

/**
 * Current user profile — gateway forwards x-user-id after JWT validation.
 * GET /users/me
 */
router.get('/me', gatewayAuth(), asyncHandler(controller.getMe));

/**
 * Admin directory with pagination and optional filters.
 * GET /users?page=&limit=&search=&role=
 */
router.get(
  '/',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(listUsersQuerySchema, 'query'),
  asyncHandler(controller.listUsers)
);

/**
 * Single profile by UUID.
 * GET /users/:id
 */
router.get(
  '/:id',
  gatewayAuth(),
  validate(userIdParamSchema, 'params'),
  selfOrAdmin('id'),
  asyncHandler(controller.getById)
);

/**
 * Update profile fields (role/email restricted to admin in service layer).
 * PUT /users/:id
 */
router.put(
  '/:id',
  gatewayAuth(),
  validate(userIdParamSchema, 'params'),
  validate(updateUserBodySchema, 'body'),
  selfOrAdmin('id'),
  asyncHandler(controller.updateById)
);

/**
 * Permanent delete — profile + auth. Admin only.
 * DELETE /users/:id
 */
router.delete(
  '/:id',
  gatewayAuth(),
  roleGuard([roles.ADMIN]),
  validate(userIdParamSchema, 'params'),
  asyncHandler(controller.removeById)
);

module.exports = router;
