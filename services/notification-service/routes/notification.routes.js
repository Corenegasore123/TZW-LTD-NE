/**
 * @file notification.routes.js
 * Public-facing notification API paths (still internal-only via middleware).
 *
 * Mounted at /notifications — called by auth-service and future peer services.
 */

const express = require('express');
const { internalOnly } = require('../middleware/internalOnly');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const {
  sendNotificationSchema,
  scheduleReminderSchema,
} = require('../validators/notification.validation');
const controller = require('../controllers/notification.controller');

const router = express.Router();

/** All routes require private network / internal secret */
router.use(internalOnly());

/**
 * POST /notifications/send
 * Immediate templated email (nodemailer).
 */
router.post('/send', validate(sendNotificationSchema), asyncHandler(controller.send));

/**
 * POST /notifications/schedule-reminder
 * Queues a future email; processed by minute cron.
 */
router.post(
  '/schedule-reminder',
  validate(scheduleReminderSchema),
  asyncHandler(controller.schedule)
);

module.exports = router;
