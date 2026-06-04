/**
 * @file enums.js
 * Canonical enum values for inspections and maintenance_logs tables.
 *
 * Keep in sync with Sequelize ENUM columns and Joi validation schemas.
 */

/** Lifecycle of a scheduled field inspection. */
const INSPECTION_STATUSES = Object.freeze([
  'scheduled',
  'completed',
  'overdue',
  'cancelled',
]);

/**
 * Outcome after POST /inspections/:id/complete.
 * `needs_attention` is accepted from the frontend and stored as needs_maintenance.
 */
const INSPECTION_RESULTS = Object.freeze([
  'pass',
  'fail',
  'needs_maintenance',
  'needs_attention',
]);

/** Maintenance work order / service log status. */
const MAINTENANCE_STATUSES = Object.freeze([
  'pending',
  'in_progress',
  'completed',
]);

/**
 * Customer appointment service types (frontend maintenance form).
 * Stored on maintenance_logs.service_type for appointment rows.
 */
const MAINTENANCE_SERVICE_TYPES = Object.freeze([
  'inspection',
  'recharge',
  'replacement',
]);

module.exports = {
  INSPECTION_STATUSES,
  INSPECTION_RESULTS,
  MAINTENANCE_STATUSES,
  MAINTENANCE_SERVICE_TYPES,
};
