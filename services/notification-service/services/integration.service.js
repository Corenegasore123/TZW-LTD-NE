/**
 * @file integration.service.js
 * Daily 08:00 cron orchestration — pulls peer internal exports and sends emails.
 *
 * Peer HTTP (internal mesh, not API gateway):
 *   GET extinguisher-service:5003/extinguishers/internal/all
 *   GET inspection-service:5004/inspections/internal/all
 *   GET inspection-service:5004/maintenance/internal/all
 *
 * Raw rows are transformed by dueReminder.builder.js into send payloads.
 * Each successful/failed send is audited in notification_logs via notification.service.js.
 */

const { fetchAllUpstreamData } = require('./upstream.client');
const { buildAllDueReminders } = require('./dueReminder.builder');
const { sendNotification } = require('./notification.service');

/**
 * Daily batch: pull due items from extinguisher + inspection internal APIs, send emails.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<{
 *   extinguisherRows: number,
 *   inspectionRows: number,
 *   maintenanceRows: number,
 *   dueCount: number,
 *   sent: number,
 *   failed: number,
 *   skipped: number
 * }>}
 */
async function runDailyReminderBatch(logger) {
  const upstream = await fetchAllUpstreamData(logger);
  const dueItems = buildAllDueReminders(upstream);

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const item of dueItems) {
    if (!item.to || !item.templateName) {
      skipped += 1;
      continue;
    }

    try {
      await sendNotification(logger, {
        to: item.to,
        subject: item.subject,
        templateName: item.templateName,
        templateData: item.templateData,
        triggeredBy: 'cron_daily',
      });
      sent += 1;
    } catch (err) {
      failed += 1;
      logger.error('Daily cron send failed', {
        to: item.to,
        templateName: item.templateName,
        err: err.message,
      });
    }
  }

  return {
    extinguisherRows: upstream.extinguishers.length,
    inspectionRows: upstream.inspections.length,
    maintenanceRows: upstream.maintenance.length,
    dueCount: dueItems.length,
    sent,
    failed,
    skipped,
  };
}

const { REMINDER_TYPE_TO_TEMPLATE } = require('../constants/templates');

/**
 * Normalizes heterogeneous peer payloads (legacy `/internal/reminders/due` shape).
 *
 * @param {object} raw
 * @returns {{ to: string, templateName: string, templateData: object, subject?: string }|null}
 */
function normalizeReminderItem(raw) {
  const to = raw.to || raw.email || raw.recipientEmail;
  if (!to) return null;

  const templateName =
    raw.templateName ||
    REMINDER_TYPE_TO_TEMPLATE[raw.reminderType] ||
    REMINDER_TYPE_TO_TEMPLATE[raw.reminder_type];

  if (!templateName) return null;

  return {
    to,
    templateName,
    templateData: raw.templateData || raw.template_data || raw,
    subject: raw.subject,
  };
}

module.exports = {
  runDailyReminderBatch,
  normalizeReminderItem,
};
