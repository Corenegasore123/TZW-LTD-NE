/**
 * @file env.js
 * Centralized environment configuration for extinguisher-service.
 *
 * Docker Compose injects DB_HOST/DB_NAME; local dev can use EXTINGUISHER_DB_* from root .env.
 * All values are read once at module load — restart the process after changing .env.
 */

const path = require('path');

/** Load repo-root .env then service-local overrides (if any). */
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
require('dotenv').config();

/** HTTP port exposed by this container (gateway proxies /api/extinguishers here). */
const PORT = Number(process.env.PORT) || 5003;

/** Node environment label for logging and error sanitization. */
const NODE_ENV = process.env.NODE_ENV || 'development';

/** When true, Sequelize logs SQL to stdout (useful locally). */
const DB_LOGGING = process.env.DB_LOGGING === 'true';

/**
 * PostgreSQL connection — prefers Docker Compose DB_* vars, falls back to EXTINGUISHER_DB_*.
 * Host `postgres_extinguisher` resolves on backend-network inside Compose.
 */
const database = {
  host: process.env.DB_HOST || process.env.EXTINGUISHER_DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.EXTINGUISHER_DB_PORT) || 5432,
  database: process.env.DB_NAME || process.env.EXTINGUISHER_DB_NAME || 'extinguisher_db',
  username: process.env.DB_USER || process.env.EXTINGUISHER_DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || process.env.EXTINGUISHER_DB_PASSWORD || '12345678',
};

/**
 * Optional shared secret for internal routes (defense in depth with private IP check).
 * Reporting-service should send `x-internal-secret` when INTERNAL_SERVICE_SECRET is set.
 */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

/** CORS origin — typically the API gateway or frontend dev server. */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:3000';

/**
 * Days before expiryDate when status becomes `expiring_soon` (matches reporting compliance buckets).
 * @type {number}
 */
const EXPIRING_SOON_DAYS = Number(process.env.EXPIRING_SOON_DAYS) || 30;

/**
 * Cron schedule for daily expiry sweep (default: 00:05 every day, server local time).
 * @type {string}
 */
const EXPIRY_CRON_SCHEDULE = process.env.EXPIRY_CRON_SCHEDULE || '5 0 * * *';

module.exports = {
  PORT,
  NODE_ENV,
  DB_LOGGING,
  database,
  INTERNAL_SERVICE_SECRET,
  CORS_ORIGIN,
  EXPIRING_SOON_DAYS,
  EXPIRY_CRON_SCHEDULE,
  isProduction: NODE_ENV === 'production',
};
