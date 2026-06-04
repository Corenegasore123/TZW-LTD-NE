/**
 * @file dueReminder.builder.js
 * Pure functions that turn upstream extinguisher/inspection/maintenance rows into
 * normalized reminder payloads for POST /notifications/send (via cron batch).
 *
 * Email resolution order:
 * 1. Explicit `customerEmail` / `notificationEmail` on the source row (future peer fields)
 * 2. `emailByCustomerId[customerId]` map (optional user-service lookup)
 * 3. NOTIFICATION_FALLBACK_EMAIL env (dev/docker without user-service wiring)
 *
 * Inventory warehouse rows (`isInventory === true`) are skipped — no customer to notify.
 */

const { NOTIFICATION_FALLBACK_EMAIL } = require('../config/env');
const { REMINDER_TYPE_TO_TEMPLATE } = require('../constants/templates');

/** Milliseconds in one calendar day for date-only comparisons */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * @param {Date} [referenceDate]
 * @returns {string} YYYY-MM-DD in local server calendar
 */
function todayDateString(referenceDate = new Date()) {
  return referenceDate.toISOString().slice(0, 10);
}

/**
 * Whole days from today until `targetDate` (date-only strings).
 * Positive = future, zero = today, negative = past.
 *
 * @param {string} targetDate - YYYY-MM-DD
 * @param {string} today
 * @returns {number}
 */
function daysUntil(targetDate, today) {
  const target = new Date(`${targetDate}T00:00:00Z`);
  const now = new Date(`${today}T00:00:00Z`);
  return Math.round((target - now) / MS_PER_DAY);
}

/**
 * Resolves recipient inbox for a customer-owned asset.
 *
 * @param {object} ctx
 * @param {string|null|undefined} ctx.customerId
 * @param {string|null|undefined} ctx.explicitEmail
 * @param {Record<string, string>} ctx.emailByCustomerId
 * @returns {string|null}
 */
function resolveRecipientEmail({ customerId, explicitEmail, emailByCustomerId }) {
  if (explicitEmail) return explicitEmail;
  if (customerId && emailByCustomerId[customerId]) {
    return emailByCustomerId[customerId];
  }
  if (NOTIFICATION_FALLBACK_EMAIL) return NOTIFICATION_FALLBACK_EMAIL;
  return null;
}

/**
 * Maps days-until-expiry to extinguisher expiry template keys.
 *
 * @param {number} daysLeft
 * @returns {string|null} templateName
 */
function expiryTemplateForDaysLeft(daysLeft) {
  if (daysLeft === 30) return REMINDER_TYPE_TO_TEMPLATE['30_day'];
  if (daysLeft === 14) return REMINDER_TYPE_TO_TEMPLATE['14_day'];
  if (daysLeft === 7) return REMINDER_TYPE_TO_TEMPLATE['7_day'];
  if (daysLeft <= 0) return REMINDER_TYPE_TO_TEMPLATE.final_warning;
  return null;
}

/**
 * Builds expiry reminder items from extinguisher-service internal export.
 *
 * @param {object[]} extinguishers
 * @param {Record<string, string>} emailByCustomerId
 * @param {string} today
 * @returns {object[]} items with { to, templateName, templateData, reminderType }
 */
function buildExtinguisherExpiryReminders(extinguishers, emailByCustomerId, today) {
  const items = [];

  for (const ext of extinguishers) {
    if (ext.isInventory) continue;
    if (!ext.expiryDate) continue;

    const daysLeft = daysUntil(ext.expiryDate, today);
    const templateName = expiryTemplateForDaysLeft(daysLeft);
    if (!templateName) continue;

    const to = resolveRecipientEmail({
      customerId: ext.customerId,
      explicitEmail: ext.customerEmail || ext.notificationEmail,
      emailByCustomerId,
    });
    if (!to) continue;

    items.push({
      to,
      templateName,
      reminderType:
        daysLeft === 30
          ? '30_day'
          : daysLeft === 14
            ? '14_day'
            : daysLeft === 7
              ? '7_day'
              : 'final_warning',
      templateData: {
        firstName: ext.customerName || 'Customer',
        serialNumber: ext.serialNumber,
        type: ext.type,
        location: ext.location || ext.building,
        expiryDate: ext.expiryDate,
        extinguisherId: ext.id,
      },
      extinguisherId: ext.id,
      userId: ext.customerId || null,
    });
  }

  return items;
}

/**
 * Inspection reminders:
 * - `scheduled` with date = tomorrow → inspection_scheduled (day-before notice)
 * - `overdue` → inspection_failed (customer must act)
 *
 * @param {object[]} inspections
 * @param {Map<string, object>} extinguisherById
 * @param {Record<string, string>} emailByCustomerId
 * @param {string} today
 * @returns {object[]}
 */
function buildInspectionReminders(inspections, extinguisherById, emailByCustomerId, today) {
  const items = [];
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  for (const insp of inspections) {
    const ext = extinguisherById.get(insp.extinguisherId);
    if (!ext || ext.isInventory) continue;

    let templateName = null;
    let reminderType = null;

    if (insp.status === 'scheduled' && insp.scheduledDate === tomorrowStr) {
      templateName = REMINDER_TYPE_TO_TEMPLATE.inspection_scheduled;
      reminderType = 'inspection_scheduled';
    } else if (insp.status === 'overdue') {
      templateName = REMINDER_TYPE_TO_TEMPLATE.inspection_failed;
      reminderType = 'inspection_failed';
    }

    if (!templateName) continue;

    const to = resolveRecipientEmail({
      customerId: ext.customerId,
      explicitEmail: insp.customerEmail || ext.customerEmail,
      emailByCustomerId,
    });
    if (!to) continue;

    items.push({
      to,
      templateName,
      reminderType,
      templateData: {
        firstName: ext.customerName || 'Customer',
        serialNumber: ext.serialNumber,
        scheduledDate: insp.scheduledDate,
        location: ext.location || ext.building,
        extinguisherId: ext.id,
        inspectionId: insp.id,
        reason:
          insp.status === 'overdue'
            ? 'Your scheduled inspection date has passed. Please contact TZW to reschedule.'
            : undefined,
      },
      inspectionId: insp.id,
      extinguisherId: ext.id,
      userId: ext.customerId || null,
    });
  }

  return items;
}

/**
 * Pending customer appointments with scheduledDate = tomorrow → maintenance_scheduled.
 *
 * @param {object[]} maintenanceRows
 * @param {Map<string, object>} extinguisherById
 * @param {Record<string, string>} emailByCustomerId
 * @param {string} today
 * @returns {object[]}
 */
function buildMaintenanceReminders(maintenanceRows, extinguisherById, emailByCustomerId, today) {
  const items = [];
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  for (const row of maintenanceRows) {
    if (!row.scheduledDate || row.scheduledDate !== tomorrowStr) continue;
    if (row.status && !['pending', 'scheduled', 'confirmed'].includes(row.status)) continue;

    const ext = extinguisherById.get(row.extinguisherId);
    const customerId = row.customerId || ext?.customerId;
    const to = resolveRecipientEmail({
      customerId,
      explicitEmail: row.customerEmail,
      emailByCustomerId,
    });
    if (!to) continue;

    items.push({
      to,
      templateName: 'maintenance_scheduled',
      reminderType: 'maintenance_scheduled',
      templateData: {
        firstName: row.customerName || ext?.customerName || 'Customer',
        serialNumber: ext?.serialNumber,
        scheduledDate: row.scheduledDate,
        serviceType: row.serviceType,
        extinguisherId: row.extinguisherId,
      },
      inspectionId: row.inspectionId || null,
      extinguisherId: row.extinguisherId,
      userId: customerId || null,
    });
  }

  return items;
}

/**
 * Aggregates all due reminders for the daily cron from peer internal exports.
 *
 * @param {object} upstream
 * @param {object[]} upstream.extinguishers
 * @param {object[]} upstream.inspections
 * @param {object[]} upstream.maintenance
 * @param {Record<string, string>} [emailByCustomerId]
 * @param {Date} [referenceDate]
 * @returns {object[]}
 */
function buildAllDueReminders(
  { extinguishers, inspections, maintenance },
  emailByCustomerId = {},
  referenceDate = new Date()
) {
  const today = todayDateString(referenceDate);
  const extinguisherById = new Map(extinguishers.map((e) => [e.id, e]));

  return [
    ...buildExtinguisherExpiryReminders(extinguishers, emailByCustomerId, today),
    ...buildInspectionReminders(inspections, extinguisherById, emailByCustomerId, today),
    ...buildMaintenanceReminders(maintenance, extinguisherById, emailByCustomerId, today),
  ];
}

module.exports = {
  buildAllDueReminders,
  buildExtinguisherExpiryReminders,
  buildInspectionReminders,
  buildMaintenanceReminders,
  resolveRecipientEmail,
  daysUntil,
  todayDateString,
};
