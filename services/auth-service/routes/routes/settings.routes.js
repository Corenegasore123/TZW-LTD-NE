/**
 * @file settings.routes.js
 * Runtime settings for admin UI.
 */

const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const roleGuard = require('../middleware/roleGuard');
const { roles } = require('@tzw-ltd/shared');
const settingsController = require('../controllers/settings.controller');

const router = express.Router();

router.get(
  '/',
  authenticate,
  roleGuard([roles.ADMIN]),
  asyncHandler(settingsController.list)
);

router.put(
  '/:key',
  authenticate,
  roleGuard([roles.ADMIN]),
  asyncHandler(settingsController.update)
);

module.exports = router;
