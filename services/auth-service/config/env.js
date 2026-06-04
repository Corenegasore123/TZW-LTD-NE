/**
 * @file env.js
 * Centralized environment configuration for auth-service.
 *
 * Docker Compose injects DB_HOST/DB_NAME; local dev can use AUTH_DB_* from root .env.
 * JWT secrets MUST be long random strings in production.
 */

const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

/** HTTP port — gateway proxies stripped `/auth` prefix to this service. */
const PORT = Number(process.env.PORT) || 5001;

/** Node environment — controls error sanitization and cookie `secure` flag. */
const NODE_ENV = process.env.NODE_ENV || 'development';

/** Log SQL when true (local debugging only). */
const DB_LOGGING = process.env.DB_LOGGING === 'true';

/**
 * PostgreSQL auth_db connection.
 * Host `postgres_auth` resolves on backend-network inside Docker Compose.
 */
const database = {
  host: process.env.DB_HOST || process.env.AUTH_DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.AUTH_DB_PORT) || 5432,
  database: process.env.DB_NAME || process.env.AUTH_DB_NAME || 'auth_db',
  username: process.env.DB_USER || process.env.AUTH_DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || process.env.AUTH_DB_PASSWORD || '12345678',
};

/** Short-lived access JWT signing secret. */
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me';

/** Long-lived refresh JWT signing secret (separate from access). */
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me';

/** Access token TTL (jsonwebtoken duration string). */
const JWT_ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';

/** Refresh token TTL. */
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

/** httpOnly cookie name for refresh token rotation. */
const REFRESH_COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || 'fems_refresh_token';

/** Set Secure flag on refresh cookie (true behind HTTPS). */
const REFRESH_COOKIE_SECURE = process.env.REFRESH_COOKIE_SECURE === 'true';

/** SameSite policy for refresh cookie (lax | strict | none). */
const REFRESH_COOKIE_SAME_SITE = process.env.REFRESH_COOKIE_SAME_SITE || 'lax';

/** Internal user-service base URL for profile creation on register. */
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5002';

/** Internal notification-service base URL for transactional email. */
const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:5006';

/**
 * Optional shared secret sent as `x-internal-secret` on outbound internal calls.
 * Should match user-service INTERNAL_SERVICE_SECRET when set.
 */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

/** OTP validity window for login and password reset (milliseconds). */
const OTP_EXPIRY_MS = 5 * 60 * 1000;

/**
 * When true and OTP email fails, log the code to auth-service logs and still return success.
 * Use for local Docker when SMTP is blocked; set false in production.
 */
const ALLOW_DEV_OTP_LOG =
  process.env.ALLOW_DEV_OTP_LOG === 'true' || NODE_ENV !== 'production';

/** bcrypt cost factor — spec requires 12 rounds. */
const BCRYPT_ROUNDS = 12;

/** CORS origin — API gateway or Vite dev server. */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:3000';

module.exports = {
  PORT,
  NODE_ENV,
  DB_LOGGING,
  database,
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRY,
  JWT_REFRESH_EXPIRY,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_SECURE,
  REFRESH_COOKIE_SAME_SITE,
  USER_SERVICE_URL,
  NOTIFICATION_SERVICE_URL,
  INTERNAL_SERVICE_SECRET,
  OTP_EXPIRY_MS,
  ALLOW_DEV_OTP_LOG,
  BCRYPT_ROUNDS,
  CORS_ORIGIN,
  isProduction: NODE_ENV === 'production',
};
