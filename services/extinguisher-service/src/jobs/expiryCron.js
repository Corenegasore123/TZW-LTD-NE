/**
 * @file expiryCron.js
 * node-cron daily job that marks extinguishers expired per FEMS specification.
 *
 * Schedule defaults to 00:05 daily (EXPIRY_CRON_SCHEDULE env). The job calls
 * extinguisher.service.markExpiredBatch() which re-runs deriveStatus() for every row.
 */

const cron = require('node-cron');
const { createLogger } = require('@tzw-ltd/shared');
const { EXPIRY_CRON_SCHEDULE, CRON_TIMEZONE } = require('../config/env');
const extinguisherService = require('../services/extinguisher.service');

const log = createLogger('extinguisher-service-cron');

/** Holds the scheduled task reference for graceful shutdown. */
let scheduledTask = null;
let expiryJobRunning = false;

/**
 * Registers the daily expiry sweep cron job.
 * @returns {import('node-cron').ScheduledTask}
 */
function startExpiryCron() {
  if (scheduledTask) {
    return scheduledTask;
  }

  if (!cron.validate(EXPIRY_CRON_SCHEDULE)) {
    log.error('Invalid EXPIRY_CRON_SCHEDULE — cron not started', {
      schedule: EXPIRY_CRON_SCHEDULE,
    });
    return null;
  }

  scheduledTask = cron.schedule(
    EXPIRY_CRON_SCHEDULE,
    async () => {
      if (expiryJobRunning) {
        log.warn('Expiry cron skipped — previous run still in progress');
        return;
      }
      expiryJobRunning = true;
      log.info('Running daily extinguisher expiry sweep');
      try {
        const result = await extinguisherService.markExpiredBatch();
        log.info('Expiry sweep completed', result);
      } catch (err) {
        log.error('Expiry sweep failed', { message: err.message, stack: err.stack });
      } finally {
        expiryJobRunning = false;
      }
    },
    { scheduled: true, timezone: CRON_TIMEZONE }
  );

  extinguisherService
    .markExpiredBatch()
    .then((r) => log.info('Startup expiry sweep', r))
    .catch((err) => log.warn('Startup expiry sweep failed', { message: err.message }));

  log.info('Expiry cron scheduled', { schedule: EXPIRY_CRON_SCHEDULE, timezone: CRON_TIMEZONE });
  return scheduledTask;
}

/**
 * Stops the cron task (used on process shutdown).
 */
function stopExpiryCron() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    log.info('Expiry cron stopped');
  }
}

module.exports = { startExpiryCron, stopExpiryCron };
