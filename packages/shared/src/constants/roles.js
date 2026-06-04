/**
 * @file roles.js
 * Canonical role identifiers for FEMS authorization.
 *
 * These string values must match:
 * - JWT claims and database `role` columns in the auth service
 * - Gateway header `x-user-role` forwarded to downstream microservices
 * - Frontend route guards (admin vs customer dashboards)
 *
 * Always import from this module instead of hard-coding role strings in services.
 */

/**
 * Platform administrator: full access to customers, extinguishers, inspections,
 * reports, audit logs, and system settings.
 * @type {string}
 */
const ADMIN = 'ADMIN';

/**
 * Field inspector: executes assigned inspections and maintenance — does not
 * register physical extinguisher assets (that is ADMIN-only).
 * @type {string}
 */
const INSPECTOR = 'INSPECTOR';

/**
 * Building resident / staff: view status, request inspections, report issues.
 * Does not create extinguishers or staff operational reports.
 * @type {string}
 */
const USER = 'USER';

/**
 * Frozen list of every valid role value. Useful for Joi enums, DB checks, and seed scripts.
 * @type {readonly string[]}
 */
const ALL_ROLES = Object.freeze([ADMIN, INSPECTOR, USER]);

/**
 * Roles that may access staff/admin API surfaces (excludes end customers).
 * @type {readonly string[]}
 */
const STAFF_ROLES = Object.freeze([ADMIN, INSPECTOR]);

module.exports = {
  ADMIN,
  INSPECTOR,
  USER,
  ALL_ROLES,
  STAFF_ROLES,
};
