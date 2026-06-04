/**
 * @file scheduledReminder.cron.js
 * node-cron job — every minute processes rows in scheduled_reminders where send_at <= now.
 */

const cron = require('node-cron');
const { processDueScheduledReminders } = require('../services/reminder.service');

let minuteJobRunning = false;

/**
 * @param {import('winston').Logger} logger
 * @returns {import('node-cron').ScheduledTask}
 */
function startScheduledReminderCron(logger) {
  const task = cron.schedule('* * * * *', async () => {
    if (minuteJobRunning) return;

    minuteJobRunning = true;
    try {
      const stats = await processDueScheduledReminders(logger);
      if (stats.processed > 0) {
        logger.info('Scheduled reminder processor finished', stats);
      }
    } catch (err) {
      logger.error('Scheduled reminder processor error', { err: err.message });
    } finally {
      minuteJobRunning = false;
    }
  });

  logger.info('Scheduled reminder cron registered (every minute)');
  return task;
}

module.exports = {
  startScheduledReminderCron,
};
