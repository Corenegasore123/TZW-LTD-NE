/**
 * @file overdueInspections.job.js
 * node-cron job — marks past-due scheduled inspections as overdue.
 *
 * Plain English schedule (default `0 8 * * *`):
 * - minute: 0
 * - hour: 8  → runs every day at 08:00 server local time
 * - day-of-month: *
 * - month: *
 * - day-of-week: *
 *
 * Notification-service has its own cron that reads GET /inspections/internal/all
 * and emails inspection_overdue; this job only updates inspection_db.status.
 */

const cron = require('node-cron');
const { OVERDUE_CRON_SCHEDULE, CRON_TIMEZONE } = require('../config/env');
const inspectionService = require('../services/inspection.service');

let overdueJobRunning = false;

/**
 * Registers the overdue sweep cron on the running process.
 *
 * @param {import('winston').Logger} logger
 * @returns {import('node-cron').ScheduledTask|null}
 */
function startOverdueInspectionsJob(logger) {
  if (!cron.validate(OVERDUE_CRON_SCHEDULE)) {
    logger.error('Invalid OVERDUE_CRON_SCHEDULE — cron not started', {
      expression: OVERDUE_CRON_SCHEDULE,
    });
    return null;
  }

  const task = cron.schedule(
    OVERDUE_CRON_SCHEDULE,
    async () => {
      if (overdueJobRunning) {
        logger.warn('Overdue inspection cron skipped — previous run still in progress');
        return;
      }
      overdueJobRunning = true;
      try {
        const updated = await inspectionService.markOverdueInspections();
        logger.info('Overdue inspection cron completed', { rowsMarkedOverdue: updated });
      } catch (err) {
        logger.error('Overdue inspection cron failed', { message: err.message });
      } finally {
        overdueJobRunning = false;
      }
    },
    { scheduled: true, timezone: CRON_TIMEZONE }
  );

  inspectionService
    .markOverdueInspections()
    .then((n) => logger.info('Startup overdue sweep', { rowsMarkedOverdue: n }))
    .catch((err) => logger.warn('Startup overdue sweep failed', { message: err.message }));

  logger.info('Overdue inspection cron registered', {
    schedule: OVERDUE_CRON_SCHEDULE,
    timezone: CRON_TIMEZONE,
  });
  return task;
}

module.exports = { startOverdueInspectionsJob };
