/**
 * @file admin.routes.js
 * Admin-only routes mounted at /auth/admin.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const roleGuard = require('../middleware/roleGuard');
const { roles } = require('@tzw-ltd/shared');
const { createStaffSchema } = require('../validators/admin.validation');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.post(
  '/staff',
  authenticate,
  roleGuard([roles.ADMIN]),
  validate(createStaffSchema),
  asyncHandler(adminController.createStaff)
);

module.exports = router;
