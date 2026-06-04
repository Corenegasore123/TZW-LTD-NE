/**
 * @file statusLogic.js
 * Automatic status and inspection date calculations for Extinguisher records.
 *
 * Centralizes business rules required by the FEMS specification:
 * - On create: pending_inspection when not inventory and no lastInspectionDate
 * - On update: recalculate nextInspectionDate when lastInspectionDate changes
 * - Daily cron + create/update: mark expired / expiring_soon from expiryDate
 *
 * Keeping this logic out of the Sequelize model makes unit testing and cron reuse simpler.
 */

const { EXPIRING_SOON_DAYS } = require('../config/env');

/** Six months in milliseconds — spec default for next inspection window. */
const SIX_MONTHS_MS = 6 * 30 * 24 * 60 * 60 * 1000;

/**
 * Returns today's date at UTC midnight for consistent date-only comparisons.
 * @returns {Date}
 */
function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Parses a date string or Date into UTC midnight.
 * @param {string|Date|null|undefined} value
 * @returns {Date|null}
 */
function toUtcDateOnly(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * True when expiry is strictly before today (expired).
 * @param {Date|null} expiryDate
 * @returns {boolean}
 */
function isExpired(expiryDate) {
  const expiry = toUtcDateOnly(expiryDate);
  if (!expiry) return false;
  return expiry < startOfTodayUtc();
}

/**
 * True when expiry falls within the next N days (inclusive of today).
 * @param {Date|null} expiryDate
 * @param {number} [withinDays]
 * @returns {boolean}
 */
function isExpiringSoon(expiryDate, withinDays = EXPIRING_SOON_DAYS) {
  const expiry = toUtcDateOnly(expiryDate);
  if (!expiry || isExpired(expiry)) return false;
  const today = startOfTodayUtc();
  const horizon = new Date(today);
  horizon.setUTCDate(horizon.getUTCDate() + withinDays);
  return expiry >= today && expiry <= horizon;
}

/**
 * Computes nextInspectionDate = lastInspectionDate + 6 months (spec default cadence).
 * @param {string|Date|null} lastInspectionDate
 * @returns {Date|null}
 */
function computeNextInspectionDate(lastInspectionDate) {
  const last = toUtcDateOnly(lastInspectionDate);
  if (!last) return null;
  return new Date(last.getTime() + SIX_MONTHS_MS);
}

/**
 * Derives the canonical status enum from dates, inventory flag, and optional manual override.
 *
 * Priority:
 * 1. expired — expiryDate < today
 * 2. expiring_soon — expiry within EXPIRING_SOON_DAYS (customer/deployed units)
 * 3. in_stock — warehouse inventory with isInventory true and not expired
 * 4. pending_inspection — deployed unit without lastInspectionDate
 * 5. active — deployed unit with inspection history and valid expiry
 * 6. Preserve maintenance / decommissioned when explicitly set and not expired
 *
 * @param {object} row
 * @param {boolean} row.isInventory
 * @param {string|Date|null} row.expiryDate
 * @param {string|Date|null} row.lastInspectionDate
 * @param {string|null} row.customerId
 * @param {string} [row.status] - Current persisted status (for maintenance/decommissioned)
 * @returns {string}
 */
function deriveStatus(row) {
  const { isInventory, expiryDate, lastInspectionDate, customerId, status } = row;

  if (isExpired(expiryDate)) {
    return 'expired';
  }

  if (isInventory) {
    return 'in_stock';
  }

  if (isExpiringSoon(expiryDate)) {
    return 'expiring_soon';
  }

  if (status === 'maintenance' || status === 'decommissioned') {
    return status;
  }

  if (!lastInspectionDate && !customerId) {
    return 'pending_inspection';
  }

  if (!lastInspectionDate && customerId) {
    return 'pending_inspection';
  }

  return 'active';
}

const MANUAL_STATUSES = [
  'active',
  'pending_inspection',
  'in_stock',
  'expiring_soon',
  'maintenance',
  'decommissioned',
];

/**
 * Applies auto-logic fields before Sequelize create/update.
 * On create, an explicit `status` from the form is kept unless safety rules override (expired).
 *
 * @param {object} payload - Incoming body merged with existing row on update
 * @param {object} [options]
 * @param {boolean} [options.isCreate]
 * @returns {object}
 */
function applyAutoLogic(payload, options = {}) {
  const merged = { ...payload };
  const requestedStatus = merged.status;

  if (merged.lastInspectionDate !== undefined) {
    merged.nextInspectionDate = computeNextInspectionDate(merged.lastInspectionDate);
  }

  const derived = deriveStatus({
    isInventory: Boolean(merged.isInventory),
    expiryDate: merged.expiryDate,
    lastInspectionDate: merged.lastInspectionDate,
    customerId: merged.customerId ?? null,
    status: merged.status,
  });

  if (options.isCreate && requestedStatus && MANUAL_STATUSES.includes(requestedStatus)) {
    if (derived === 'expired') {
      merged.status = 'expired';
    } else if (requestedStatus === 'maintenance' || requestedStatus === 'decommissioned') {
      merged.status = requestedStatus;
      merged.isInventory = false;
    } else if (derived === 'expiring_soon' && !['in_stock', 'maintenance', 'decommissioned'].includes(requestedStatus)) {
      merged.status = 'expiring_soon';
      merged.isInventory = false;
    } else {
      merged.status = requestedStatus;
      merged.isInventory = requestedStatus === 'in_stock';
    }
  } else {
    merged.status = derived;
    if (merged.status === 'in_stock') {
      merged.isInventory = true;
    }
  }

  return merged;
}

module.exports = {
  startOfTodayUtc,
  toUtcDateOnly,
  isExpired,
  isExpiringSoon,
  computeNextInspectionDate,
  deriveStatus,
  applyAutoLogic,
  SIX_MONTHS_MS,
};
