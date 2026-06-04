/**
 * @file env.js
 * Centralized environment configuration for user-service.
 *
 * Docker Compose injects DB_HOST/DB_NAME; local dev can use USER_DB_* from root .env.
 * All values are read once at module load — restart the process after changing .env.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
require('dotenv').config();

/** HTTP port exposed by this container (gateway proxies /api/users here). */
const PORT = Number(process.env.PORT) || 5002;

/** Node environment label for logging and error sanitization. */
const NODE_ENV = process.env.NODE_ENV || 'development';

/** When true, Sequelize logs SQL to stdout (useful locally). */
const DB_LOGGING = process.env.DB_LOGGING === 'true';

/**
 * PostgreSQL connection — prefers Docker Compose DB_* vars, falls back to USER_DB_*.
 * Host `postgres_user` resolves on backend-network inside Compose.
 */
const database = {
  host: process.env.DB_HOST || process.env.USER_DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.USER_DB_PORT) || 5432,
  database: process.env.DB_NAME || process.env.USER_DB_NAME || 'user_db',
  username: process.env.DB_USER || process.env.USER_DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || process.env.USER_DB_PASSWORD || '12345678',
};

/**
 * Optional shared secret for internal routes (defense in depth).
 * Auth-service should send `x-internal-secret` when calling POST /users/internal.
 */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

/** Internal auth-service base URL for permanent user deletion. */
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:5001';

/** CORS origin — typically the API gateway or frontend dev server. */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:3000';

module.exports = {
  PORT,
  NODE_ENV,
  DB_LOGGING,
  database,
  INTERNAL_SERVICE_SECRET,
  AUTH_SERVICE_URL,
  CORS_ORIGIN,
  isProduction: NODE_ENV === 'production',
};
