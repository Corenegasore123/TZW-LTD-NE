/**
 * @file env.js
 * Environment configuration for reporting-service (port 5005, no database).
 *
 * Loads root `.env` when present so Docker Compose and local dev share variables.
 * Upstream URLs use Docker DNS hostnames on backend-network.
 */

const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
require('dotenv').config();

/** HTTP listen port — gateway proxies `/api/reports` → `/reports` on this port. */
const PORT = Number(process.env.PORT) || 5005;

/** Node environment — affects error detail and log verbosity. */
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * CORS allowed origin — typically the API gateway or Vite dev server.
 * Reporting is not called directly from browsers in production.
 */
const CORS_ORIGIN = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000';

/**
 * Base URL for extinguisher-service internal aggregation endpoints.
 * @type {string}
 */
const EXTINGUISHER_SERVICE_URL =
  process.env.EXTINGUISHER_SERVICE_URL || 'http://extinguisher-service:5003';

/**
 * Base URL for inspection-service (inspections + maintenance internal routes).
 * @type {string}
 */
const INSPECTION_SERVICE_URL =
  process.env.INSPECTION_SERVICE_URL || 'http://inspection-service:5004';

/**
 * User profiles for inspector/technician names in reports.
 * @type {string}
 */
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5002';

/** Axios timeout for upstream internal calls (milliseconds). */
const UPSTREAM_TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS) || 15000;

/**
 * Shared mesh secret for GET /internal/* on peer services.
 * Must match extinguisher-service and inspection-service when set cluster-wide.
 */
const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

module.exports = {
  PORT,
  NODE_ENV,
  CORS_ORIGIN,
  EXTINGUISHER_SERVICE_URL,
  INSPECTION_SERVICE_URL,
  USER_SERVICE_URL,
  UPSTREAM_TIMEOUT_MS,
  INTERNAL_SERVICE_SECRET,
};
