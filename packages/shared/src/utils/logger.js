/**
 * @file logger.js
 * Winston logger factory for FEMS microservices.
 *
 * Each service should call `createLogger('auth-service')` once at startup and
 * reuse the instance for request logs, DB errors, and inter-service calls.
 *
 * Outputs:
 * - Console: colorized simple format in development-friendly reading
 * - File: `logs/service.log` as JSON lines for aggregation/search
 */

const path = require('path');
const fs = require('fs');
const winston = require('winston');

/** Directory under the service cwd where rotated log files are written. */
const LOGS_DIR = 'logs';

/**
 * Ensures the `logs/` directory exists relative to `process.cwd()`.
 * Called lazily on first `createLogger` invocation.
 */
function ensureLogsDir() {
  const dir = path.join(process.cwd(), LOGS_DIR);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * Creates a Winston logger scoped to a microservice name.
 *
 * @param {string} serviceName - Short identifier, e.g. `gateway`, `auth-service`
 * @param {object} [options]
 * @param {string} [options.level=process.env.LOG_LEVEL || 'info'] - Minimum log level
 * @param {boolean} [options.silent=false] - Suppress all transports (useful in tests)
 * @returns {winston.Logger}
 */
function createLogger(serviceName, options = {}) {
  if (!serviceName || typeof serviceName !== 'string') {
    throw new Error('createLogger requires a non-empty serviceName string');
  }

  const level = options.level ?? process.env.LOG_LEVEL ?? 'info';
  const silent = options.silent ?? false;
  const logsDir = ensureLogsDir();
  /** Single shared log file per process; `service` field in JSON distinguishes microservices. */
  const logFile = path.join(logsDir, 'service.log');

  /**
   * defaultMeta is merged into every log line so centralized tools can filter by service.
   */
  const logger = winston.createLogger({
    level,
    silent,
    defaultMeta: { service: serviceName },
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ),
    transports: [
      /**
       * Console transport: human-readable while containers still stream stdout.
       * JSON is reserved for the file transport below.
       */
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ level: lvl, message, service, timestamp, stack }) => {
            const prefix = `[${timestamp}] [${service}] ${lvl}:`;
            return stack ? `${prefix} ${message}\n${stack}` : `${prefix} ${message}`;
          })
        ),
      }),
      /**
       * File transport: one JSON object per line for ELK/Loki/Datadog ingestion.
       */
      new winston.transports.File({
        filename: logFile,
        maxsize: 5 * 1024 * 1024,
        maxFiles: 5,
        tailable: true,
      }),
    ],
  });

  return logger;
}

module.exports = {
  LOGS_DIR,
  createLogger,
};
