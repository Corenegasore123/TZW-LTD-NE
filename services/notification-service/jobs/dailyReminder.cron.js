/**
 * @file dailyReminder.cron.js
 * node-cron job — every day at 08:00 (configurable) pulls peer internal exports:
 *   GET /extinguishers/internal/all
 *   GET /inspections/internal/all
 *   GET /maintenance/internal/all
 * then builds due reminders and sends templated emails via nodemailer.
 */

const cron = require('node-cron');
const { DAILY_CRON_EXPRESSION, CRON_TIMEZONE } = require('../config/env');
const { runDailyReminderBatch } = require('../services/integration.service');

/** Prevents overlapping runs if SMTP is slow */
let dailyJobRunning = false;

/**
 * Registers the daily reminder cron with the service logger.
 *
 * @param {import('winston').Logger} logger
 * @returns {import('node-cron').ScheduledTask}
 */
function startDailyReminderCron(logger) {
  const task = cron.schedule(
    DAILY_CRON_EXPRESSION,
    async () => {
      if (dailyJobRunning) {
        logger.warn('Daily reminder cron skipped — previous run still in progress');
        return;
      }

      dailyJobRunning = true;
      logger.info('Daily reminder cron started', {
        expression: DAILY_CRON_EXPRESSION,
        timezone: CRON_TIMEZONE,
      });

      try {
        const stats = await runDailyReminderBatch(logger);
        logger.info('Daily reminder cron finished', stats);
      } catch (err) {
        logger.error('Daily reminder cron error', { err: err.message, stack: err.stack });
      } finally {
        dailyJobRunning = false;
      }
    },
    {
      scheduled: true,
      timezone: CRON_TIMEZONE,
    }
  );

  logger.info('Daily reminder cron registered', {
    expression: DAILY_CRON_EXPRESSION,
    timezone: CRON_TIMEZONE,
  });

  return task;
}

module.exports = {
  startDailyReminderCron,
};
