/**
 * @file notification.controller.js
 * HTTP handlers for notification-service routes.
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const { sendNotification, listNotificationLogs } = require('../services/notification.service');
const { scheduleReminder } = require('../services/reminder.service');
const { runDailyReminderBatch } = require('../services/integration.service');
const { TEMPLATE_NAMES } = require('../constants/templates');

/**
 * POST /notifications/send
 * @type {import('express').RequestHandler}
 */
async function send(req, res) {
  const result = await sendNotification(req.app.locals.logger, {
    to: req.body.to,
    subject: req.body.subject,
    templateName: req.body.templateName,
    templateData: req.body.templateData,
    triggeredBy: req.body.triggeredBy || 'api',
  });

  return sendSuccess(res, {
    status: 201,
    message:
      result.emailDelivered === false
        ? 'Notification logged (SMTP not configured)'
        : 'Notification sent',
    data: {
      logId: result.log.id,
      status: result.log.status,
      messageId: result.log.messageId,
      templateName: result.log.templateName,
      recipientEmail: result.log.recipientEmail,
      emailDelivered: result.emailDelivered,
    },
  });
}

/**
 * POST /notifications/schedule-reminder
 * @type {import('express').RequestHandler}
 */
async function schedule(req, res) {
  const row = await scheduleReminder(req.body);

  return sendSuccess(res, {
    status: 201,
    message: 'Reminder scheduled',
    data: {
      id: row.id,
      recipientEmail: row.recipientEmail,
      templateName: row.templateName,
      sendAt: row.sendAt,
      status: row.status,
    },
  });
}

/**
 * GET /internal/templates — lists supported template keys (discovery for peers).
 * @type {import('express').RequestHandler}
 */
async function listTemplates(req, res) {
  return sendSuccess(res, {
    message: 'Supported email templates',
    data: { templates: TEMPLATE_NAMES },
  });
}

/**
 * GET /internal/logs — paginated notification_logs for support.
 * @type {import('express').RequestHandler}
 */
async function listLogs(req, res) {
  const { rows, pagination } = await listNotificationLogs(req.query);

  return sendSuccess(res, {
    message: 'Notification logs',
    data: { logs: rows },
    pagination,
  });
}

/**
 * POST /internal/cron/daily-reminders — manual trigger for ops/testing.
 * @type {import('express').RequestHandler}
 */
async function triggerDailyCron(req, res) {
  const stats = await runDailyReminderBatch(req.app.locals.logger);

  return sendSuccess(res, {
    message: 'Daily reminder batch completed',
    data: stats,
  });
}

module.exports = {
  send,
  schedule,
  listTemplates,
  listLogs,
  triggerDailyCron,
};
