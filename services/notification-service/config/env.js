/**
 * @file env.js
 * Centralized environment configuration for notification-service.
 *
 * Docker Compose injects DB_HOST/DB_NAME for notification_db on port 5006.
 * SMTP_* variables configure nodemailer; when SMTP_HOST is empty the service
 * runs in "console transport" mode for local development (emails logged, not sent).
 */

const path = require('path');

/** Load root .env then service-local overrides */
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
require('dotenv').config();

/** HTTP listen port — not proxied by API gateway (internal mesh only). */
const PORT = Number(process.env.PORT) || 5006;

const NODE_ENV = process.env.NODE_ENV || 'development';

/** Log SQL when true (local debugging only). */
const DB_LOGGING = process.env.DB_LOGGING === 'true';

/**
 * PostgreSQL notification_db connection.
 * Host `postgres_notification` resolves on backend-network inside Docker Compose.
 */
const database = {
  host: process.env.DB_HOST || process.env.NOTIFICATION_DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.NOTIFICATION_DB_PORT) || 5432,
  database: process.env.DB_NAME || process.env.NOTIFICATION_DB_NAME || 'notification_db',
  username: process.env.DB_USER || process.env.NOTIFICATION_DB_USER || 'postgres',
  password:
    process.env.DB_PASSWORD || process.env.NOTIFICATION_DB_PASSWORD || '12345678',
};

/** nodemailer SMTP host — omit to use console/json transport in development */
const SMTP_HOST = process.env.SMTP_HOST || '';

const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;

/** true for port 465 implicit TLS */
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';

/**
 * When false, nodemailer accepts self-signed or intercepted TLS (dev / corporate proxy only).
 * Default: true in production, false in development unless explicitly set.
 */
const SMTP_TLS_REJECT_UNAUTHORIZED =
  process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== undefined
    ? process.env.SMTP_TLS_REJECT_UNAUTHORIZED === 'true'
    : NODE_ENV === 'production';

const SMTP_USER = process.env.SMTP_USER || '';

const SMTP_PASS = process.env.SMTP_PASS || '';

/** From header — Gmail must send as the authenticated SMTP_USER address */
const SMTP_FROM =
  process.env.SMTP_FROM ||
  (SMTP_USER ? `TZW LTD <${SMTP_USER}>` : 'TZW LTD <notifications@tzw.com>');

/**
 * Cron expression for daily reminder batch (default 08:00 Africa/Harare if TZ set).
 * Standard cron: minute hour day month weekday
 */
const DAILY_CRON_EXPRESSION = process.env.DAILY_CRON_EXPRESSION || '0 8 * * *';

/** IANA timezone for node-cron scheduled jobs */
const CRON_TIMEZONE = process.env.CRON_TIMEZONE || 'Africa/Harare';

/** Internal extinguisher-service base URL (Docker DNS) */
const EXTINGUISHER_SERVICE_URL =
  process.env.EXTINGUISHER_SERVICE_URL || 'http://extinguisher-service:5003';

/** Internal inspection-service base URL (Docker DNS) */
const INSPECTION_SERVICE_URL =
  process.env.INSPECTION_SERVICE_URL || 'http://inspection-service:5004';

/**
 * Optional shared secret for inbound/outbound internal HTTP.
 * Must match other services when INTERNAL_SERVICE_SECRET is set cluster-wide.
 */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

/** CORS — only relevant if something hits this service directly during dev */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:3000';

/**
 * When peer rows lack customer email, cron uses this inbox (dev/QA only).
 * Leave empty in production so unknown recipients are skipped instead of mis-delivered.
 */
const NOTIFICATION_FALLBACK_EMAIL = process.env.NOTIFICATION_FALLBACK_EMAIL || '';

module.exports = {
  PORT,
  NODE_ENV,
  DB_LOGGING,
  database,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_TLS_REJECT_UNAUTHORIZED,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
  DAILY_CRON_EXPRESSION,
  CRON_TIMEZONE,
  EXTINGUISHER_SERVICE_URL,
  INSPECTION_SERVICE_URL,
  INTERNAL_SERVICE_SECRET,
  CORS_ORIGIN,
  NOTIFICATION_FALLBACK_EMAIL,
  isProduction: NODE_ENV === 'production',
};
