/**
 * @file env.js
 * Centralized environment configuration for inspection-service.
 *
 * Database credentials target inspection_db on postgres_inspection in Docker Compose.
 * Outbound service URLs use Docker DNS hostnames on backend-network.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
require('dotenv').config();

/** HTTP port — gateway proxies /api/inspections and /api/maintenance here. */
const PORT = Number(process.env.PORT) || 5004;

const NODE_ENV = process.env.NODE_ENV || 'development';

/** Log SQL when true (local debugging only). */
const DB_LOGGING = process.env.DB_LOGGING === 'true';

/**
 * PostgreSQL connection for inspection_db.
 * Never points at extinguisher_db — cross-service data uses HTTP only.
 */
const database = {
  host: process.env.DB_HOST || process.env.INSPECTION_DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.INSPECTION_DB_PORT) || 5432,
  database: process.env.DB_NAME || process.env.INSPECTION_DB_NAME || 'inspection_db',
  username: process.env.DB_USER || process.env.INSPECTION_DB_USER || 'postgres',
  password:
    process.env.DB_PASSWORD || process.env.INSPECTION_DB_PASSWORD || '12345678',
};

/** Optional secret for /internal/* routes (reporting-service, notification cron). */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

/** CORS — API gateway is the only public caller. */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:3000';

/**
 * Extinguisher inventory service — used to validate extinguisherId and update
 * lastInspectionDate after completion (no direct DB access to extinguisher_db).
 */
const EXTINGUISHER_SERVICE_URL =
  process.env.EXTINGUISHER_SERVICE_URL || 'http://extinguisher-service:5003';

/**
 * Notification service — sends inspection_scheduled and inspection_failed emails.
 * Internal-only; not exposed through the public gateway for arbitrary clients.
 */
const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:5006';

/**
 * Optional admin inbox for failed-inspection alerts (inspection_failed template).
 */
const ADMIN_ALERT_EMAIL = process.env.ADMIN_ALERT_EMAIL || 'admin@fems.com';

/** Cron expression for overdue inspection sweep (default: daily 08:00 server time). */
const OVERDUE_CRON_SCHEDULE = process.env.OVERDUE_CRON_SCHEDULE || '0 8 * * *';

module.exports = {
  PORT,
  NODE_ENV,
  DB_LOGGING,
  database,
  INTERNAL_SERVICE_SECRET,
  CORS_ORIGIN,
  EXTINGUISHER_SERVICE_URL,
  NOTIFICATION_SERVICE_URL,
  ADMIN_ALERT_EMAIL,
  OVERDUE_CRON_SCHEDULE,
  isProduction: NODE_ENV === 'production',
};
