/**
 * @file staff.routes.js
 * Staff/user reads proxied via API gateway (gatewayAuth + roleGuard).
 * POST /notifications/send stays on internal-only router.
 */

const express = require('express');
const { gatewayAuth, roleGuard, roles, sendSuccess } = require('@tzw-ltd/shared');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { listLogsQuerySchema } = require('../validators/notification.validation');
const staffController = require('../controllers/staff.controller');

const router = express.Router();

/** GET /notifications/unread/count — in-app inbox not implemented; email log only */
router.get(
  '/unread/count',
  gatewayAuth(),
  roleGuard([roles.ADMIN, roles.INSPECTOR, roles.USER]),
  asyncHandler(staffController.unreadCount)
);

/** GET /notifications — delivery log (staff: all, user: own email only) */
router.get(
  '/',
  gatewayAuth(),
  roleGuard([roles.ADMIN, roles.INSPECTOR, roles.USER]),
  validate(listLogsQuerySchema, 'query'),
  asyncHandler(staffController.listForStaff)
);

/** Alias for older clients */
router.get(
  '/logs',
  gatewayAuth(),
  roleGuard([roles.ADMIN, roles.INSPECTOR, roles.USER]),
  validate(listLogsQuerySchema, 'query'),
  asyncHandler(staffController.listForStaff)
);

module.exports = router;
