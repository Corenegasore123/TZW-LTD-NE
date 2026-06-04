/**
 * @file reminder.service.js
 * Scheduled reminder queue — create rows and process due items.
 */

const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const { ScheduledReminder } = require('../models');
const { sendNotification, resolveScheduledSubject } = require('./notification.service');

/**
 * Persists a future send job (POST /notifications/schedule-reminder).
 *
 * @param {object} payload
 * @returns {Promise<import('../models/ScheduledReminder').ScheduledReminder>}
 */
async function scheduleReminder(payload) {
  const row = await ScheduledReminder.create({
    id: uuidv4(),
    recipientEmail: payload.to,
    templateName: payload.templateName,
    subject: resolveScheduledSubject(payload.templateName, payload.subject),
    templateData: payload.templateData,
    reminderType: payload.reminderType || null,
    userId: payload.userId || null,
    extinguisherId: payload.extinguisherId || null,
    inspectionId: payload.inspectionId || null,
    sendAt: new Date(payload.sendAt),
    status: 'pending',
  });

  return row;
}

/**
 * Dispatches all pending reminders whose send_at <= now.
 * Called every minute by jobs/scheduledReminder.cron.js.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<{ processed: number, sent: number, failed: number }>}
 */
async function processDueScheduledReminders(logger) {
  const now = new Date();

  const dueRows = await ScheduledReminder.findAll({
    where: {
      status: 'pending',
      sendAt: { [Op.lte]: now },
    },
    order: [['sendAt', 'ASC']],
    limit: 100,
  });

  let sent = 0;
  let failed = 0;

  for (const row of dueRows) {
    try {
      await sendNotification(logger, {
        to: row.recipientEmail,
        subject: row.subject || undefined,
        templateName: row.templateName,
        templateData: row.templateData || {},
        triggeredBy: 'scheduled_reminder',
        scheduledReminderId: row.id,
      });

      await row.update({ status: 'sent', lastError: null });
      sent += 1;
    } catch (err) {
      await row.update({ status: 'failed', lastError: err.message });
      failed += 1;
      logger.error('Scheduled reminder failed', {
        reminderId: row.id,
        err: err.message,
      });
    }
  }

  return { processed: dueRows.length, sent, failed };
}

module.exports = {
  scheduleReminder,
  processDueScheduledReminders,
};
