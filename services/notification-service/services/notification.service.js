/**
 * @file notification.service.js
 * Core send pipeline: create NotificationLog → render template → nodemailer → update status.
 */

const { v4: uuidv4 } = require('uuid');
const { AppError, parsePaginationQuery, buildPaginationMeta } = require('@tzw-ltd/shared');
const { NotificationLog } = require('../models');
const { DEFAULT_SUBJECTS } = require('../constants/templates');
const { renderTemplate } = require('./template.service');
const { sendMail, resetTransport } = require('./mailer.service');

/**
 * Sends one templated email and persists audit row.
 *
 * @param {import('winston').Logger} logger
 * @param {object} payload
 * @param {string} payload.to
 * @param {string} [payload.subject]
 * @param {string} payload.templateName
 * @param {object} [payload.templateData]
 * @param {string} [payload.triggeredBy]
 * @param {string|null} [payload.scheduledReminderId]
 * @returns {Promise<import('../models/NotificationLog').NotificationLog>}
 */
async function sendNotification(logger, payload) {
  const {
    to,
    subject: subjectOverride,
    templateName,
    templateData = {},
    triggeredBy = 'api',
    scheduledReminderId = null,
  } = payload;

  const { html, subject: defaultSubject } = renderTemplate(templateName, templateData);
  const subject = subjectOverride || defaultSubject;

  const log = await NotificationLog.create({
    id: uuidv4(),
    recipientEmail: to,
    templateName,
    subject,
    status: 'pending',
    templateData,
    triggeredBy,
    scheduledReminderId,
  });

  try {
    const { messageId } = await sendMail(logger, { to, subject, html });

    await log.update({
      status: 'sent',
      messageId,
      errorMessage: null,
    });

    logger.info('Notification sent', {
      logId: log.id,
      templateName,
      to,
      messageId,
    });

    return log;
  } catch (err) {
    await log.update({
      status: 'failed',
      errorMessage: err.message,
    });

    logger.error('Notification send failed', {
      logId: log.id,
      templateName,
      to,
      err: err.message,
    });

    resetTransport();

    throw new AppError(`Failed to send email: ${err.message}`, 502);
  }
}

/**
 * Lists recent notification logs (internal diagnostics).
 *
 * @param {object} query
 * @returns {Promise<{ rows: NotificationLog[], pagination: object }>}
 */
async function listNotificationLogs(query) {
  const { page, limit, offset } = parsePaginationQuery(query);
  const where = {};

  if (query.status) {
    where.status = query.status;
  }
  if (query.templateName) {
    where.templateName = query.templateName;
  }
  if (query.recipientEmail) {
    where.recipientEmail = String(query.recipientEmail).trim().toLowerCase();
  }

  const { rows, count } = await NotificationLog.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return {
    rows,
    pagination: buildPaginationMeta({ total: count, page, limit }),
  };
}

/**
 * Resolves subject for schedule-reminder when omitted.
 * @param {string} templateName
 * @param {string|undefined} subject
 * @returns {string|null}
 */
function resolveScheduledSubject(templateName, subject) {
  if (subject) return subject;
  return DEFAULT_SUBJECTS[templateName] || null;
}

module.exports = {
  sendNotification,
  listNotificationLogs,
  resolveScheduledSubject,
};
