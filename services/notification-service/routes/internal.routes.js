/**
 * @file internal.routes.js
 * Diagnostic and operational endpoints for the service mesh.
 *
 * Not proxied by API gateway. Useful for health deep-checks, template discovery,
 * log inspection, and manually firing the daily reminder batch during QA.
 */

const express = require('express');
const { internalOnly } = require('../middleware/internalOnly');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { listLogsQuerySchema } = require('../validators/notification.validation');
const controller = require('../controllers/notification.controller');

const router = express.Router();

router.use(internalOnly());

/** GET /internal/templates */
router.get('/templates', asyncHandler(controller.listTemplates));

/** GET /internal/logs?page=&limit=&status=&templateName= */
router.get('/logs', validate(listLogsQuerySchema, 'query'), asyncHandler(controller.listLogs));

/**
 * POST /internal/cron/daily-reminders
 * Runs the same logic as the 08:00 node-cron job on demand.
 */
router.post('/cron/daily-reminders', asyncHandler(controller.triggerDailyCron));

module.exports = router;
