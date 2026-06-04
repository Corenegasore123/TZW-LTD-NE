/**
 * @file audit.routes.js
 * Admin audit trail (notification delivery log proxy).
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const roleGuard = require('../middleware/roleGuard');
const { roles } = require('@tzw-ltd/shared');
const auditController = require('../controllers/audit.controller');

const router = express.Router();

router.get(
  '/',
  authenticate,
  roleGuard([roles.ADMIN]),
  asyncHandler(auditController.list)
);

module.exports = router;
