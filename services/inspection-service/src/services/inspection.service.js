/**
 * @file inspection.service.js
 * Business logic for inspections table — scheduling, completion, and listing.
 */

const { Op } = require('sequelize');
const { AppError, roles } = require('@tzw-ltd/shared');
const { Inspection, MaintenanceLog } = require('../models');
const integration = require('./integration.service');

/**
 * @param {object} user - Gateway identity
 * @returns {string}
 */
function normalizeRole(user) {
  return String(user?.role || '').toUpperCase();
}

/**
 * Admin must assign an inspector; inspectors cannot create schedules via API.
 * @param {object} body
 * @param {object} user
 * @returns {string} inspector UUID
 */
function resolveInspectorIdForCreate(body, user) {
  const role = normalizeRole(user);
  if (role !== roles.ADMIN) {
    throw new AppError('Only administrators can schedule inspections', 403);
  }
  if (!body.inspectorId) {
    throw new AppError('inspectorId is required when scheduling an inspection', 400);
  }
  return body.inspectorId;
}

/**
 * Inspectors may only act on inspections assigned to them.
 * @param {import('../models/Inspection')} row
 * @param {object} user
 */
function assertInspectorAssignment(row, user) {
  if (normalizeRole(user) !== roles.INSPECTOR) return;
  if (String(row.inspectorId) !== String(user.id)) {
    throw new AppError('This inspection is not assigned to you', 403);
  }
}

/**
 * Normalizes frontend result alias to DB enum value.
 * @param {string} result
 * @returns {string}
 */
function normalizeResult(result) {
  if (result === 'needs_attention') {
    return 'needs_maintenance';
  }
  return result;
}

/**
 * Maps Sequelize row to API JSON.
 * @param {import('../models/Inspection')} instance
 */
function serialize(instance) {
  return instance.toSafeJSON();
}

/**
 * Attaches serialNumber/location from extinguisher-service for UI tables.
 * @param {object[]} inspections
 * @param {Map<string, object>} extinguisherMap
 */
function attachExtinguisherFields(inspections, extinguisherMap) {
  if (!extinguisherMap?.size) return inspections;
  return inspections.map((row) => {
    const ext = extinguisherMap.get(String(row.extinguisherId));
    if (!ext) return row;
    return {
      ...row,
      serialNumber: ext.serialNumber ?? null,
      location: ext.location ?? ext.building ?? null,
      extinguisherType: ext.type ?? null,
      extinguisherStatus: ext.status ?? null,
    };
  });
}

async function enrichInspections(inspections, logger) {
  if (!inspections.length) return inspections;
  const [extMap, userMap] = await Promise.all([
    integration.fetchExtinguisherMap(logger),
    integration.fetchUserProfileMap(logger),
  ]);
  return attachInspectorFields(
    attachExtinguisherFields(inspections, extMap),
    userMap,
  );
}

function attachInspectorFields(inspections, userMap) {
  if (!userMap?.size) return inspections;
  return inspections.map((row) => {
    const profile = userMap.get(String(row.inspectorId));
    if (!profile) return row;
    return {
      ...row,
      inspectorName: profile.fullName || profile.email || null,
    };
  });
}

/**
 * Adds six months to a date-only string (default next inspection cadence).
 * @param {string|Date} date
 * @returns {string}
 */
function addSixMonths(date) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 6);
  return d.toISOString().slice(0, 10);
}

/**
 * Paginated inspection list with optional filters.
 */
async function listInspections(
  { page, limit, offset, status, extinguisherId, inspectorId, dateFrom, dateTo, sortBy, order },
  logger
) {
  const where = {};

  if (status) where.status = status;
  if (extinguisherId) where.extinguisherId = extinguisherId;
  if (inspectorId) where.inspectorId = inspectorId;

  if (dateFrom || dateTo) {
    where.scheduledDate = {};
    if (dateFrom) where.scheduledDate[Op.gte] = dateFrom;
    if (dateTo) where.scheduledDate[Op.lte] = dateTo;
  }

  const sortField =
    sortBy === 'createdAt'
      ? 'created_at'
      : sortBy === 'completedDate'
        ? 'completed_date'
        : sortBy === 'status'
          ? 'status'
          : 'scheduled_date';

  const { rows, count } = await Inspection.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sortField, order]],
  });

  const inspections = await enrichInspections(rows.map(serialize), logger);

  return {
    inspections,
    total: count,
    page,
    limit,
  };
}

/**
 * Open work: all scheduled and overdue inspections (upcoming and past due).
 */
async function listPending({ page, limit, offset, inspectorId }, logger) {
  await markOverdueInspections();

  const where = {
    status: { [Op.in]: ['scheduled', 'overdue'] },
  };
  if (inspectorId) {
    where.inspectorId = inspectorId;
  }

  const { rows, count } = await Inspection.findAndCountAll({
    where,
    limit,
    offset,
    order: [['scheduled_date', 'ASC']],
  });

  const inspections = await enrichInspections(rows.map(serialize), logger);

  return {
    inspections,
    total: count,
    page,
    limit,
  };
}

async function getById(id, logger) {
  const row = await Inspection.findByPk(id);
  if (!row) {
    throw new AppError('Inspection not found', 404);
  }
  const [inspection] = await enrichInspections([serialize(row)], logger);
  return inspection;
}

async function listByExtinguisher(extinguisherId, logger) {
  const rows = await Inspection.findAll({
    where: { extinguisherId },
    order: [['scheduled_date', 'DESC']],
  });
  return enrichInspections(rows.map(serialize), logger);
}

/**
 * Schedule inspection — validates extinguisher via HTTP, sends confirmation email.
 */
async function scheduleInspection(body, user, logger) {
  const inspectorId = resolveInspectorIdForCreate(body, user);
  const extinguisher = await integration.fetchExtinguisher(logger, body.extinguisherId, user);

  let linkedMaintenance = null;
  if (body.maintenanceId) {
    linkedMaintenance = await MaintenanceLog.findByPk(body.maintenanceId);
    if (!linkedMaintenance) {
      throw new AppError('Maintenance request not found', 404);
    }
    if (linkedMaintenance.status !== 'pending') {
      throw new AppError('This maintenance request is no longer pending', 400);
    }
    if (String(linkedMaintenance.extinguisherId) !== String(body.extinguisherId)) {
      throw new AppError('Extinguisher does not match the selected maintenance request', 400);
    }
  }

  let inspectorProfile;
  try {
    inspectorProfile = await integration.fetchUserProfile(logger, inspectorId, user);
  } catch (err) {
    if (err.statusCode === 404) {
      throw new AppError('Assigned inspector not found', 404);
    }
    throw err;
  }

  if (String(inspectorProfile.role || '').toUpperCase() !== roles.INSPECTOR) {
    throw new AppError('inspectorId must reference a user with role INSPECTOR', 400);
  }

  const row = await Inspection.create({
    extinguisherId: body.extinguisherId,
    inspectorId,
    scheduledDate: body.scheduledDate,
    scheduledTime: body.scheduledTime || null,
    status: 'scheduled',
    findings: body.findings || null,
    recommendations: body.recommendations || null,
    nextInspectionDate: body.nextInspectionDate || null,
  });

  if (linkedMaintenance) {
    await linkedMaintenance.update({
      status: 'in_progress',
      inspectionId: row.id,
      technicianId: inspectorId,
    });
  }

  const recipient = inspectorProfile.email;
  try {
    await integration.sendInspectionScheduledEmail(logger, {
      to: recipient,
      templateData: {
        serialNumber: extinguisher.serialNumber,
        scheduledDate: body.scheduledDate,
        location: extinguisher.location,
        building: extinguisher.building,
        inspectorName: inspectorProfile.fullName || inspectorProfile.email,
      },
    });
  } catch (err) {
    logger.warn('inspection_scheduled notification failed (inspection still created)', {
      inspectionId: row.id,
      message: err.message,
    });
  }

  const [inspection] = await enrichInspections([serialize(row)], logger);
  return inspection;
}

/**
 * Update mutable fields on a non-completed inspection.
 */
async function updateInspection(id, body, user, logger) {
  if (normalizeRole(user) !== roles.ADMIN) {
    throw new AppError('Only administrators can update scheduled inspections', 403);
  }

  const row = await Inspection.findByPk(id);
  if (!row) {
    throw new AppError('Inspection not found', 404);
  }

  if (row.status === 'completed') {
    throw new AppError('Completed inspections cannot be edited; create a new schedule', 400);
  }

  if (body.inspectorId) {
    const profile = await integration.fetchUserProfile(logger, body.inspectorId, user);
    if (String(profile.role || '').toUpperCase() !== roles.INSPECTOR) {
      throw new AppError('inspectorId must reference a user with role INSPECTOR', 400);
    }
  }

  await row.update({
    inspectorId: body.inspectorId ?? row.inspectorId,
    scheduledDate: body.scheduledDate ?? row.scheduledDate,
    scheduledTime: body.scheduledTime !== undefined ? body.scheduledTime : row.scheduledTime,
    status: body.status ?? row.status,
    findings: body.findings !== undefined ? body.findings : row.findings,
    recommendations:
      body.recommendations !== undefined ? body.recommendations : row.recommendations,
    nextInspectionDate:
      body.nextInspectionDate !== undefined ? body.nextInspectionDate : row.nextInspectionDate,
  });

  const [inspection] = await enrichInspections([serialize(row)], logger);
  return inspection;
}

async function deleteInspection(id) {
  const row = await Inspection.findByPk(id);
  if (!row) {
    throw new AppError('Inspection not found', 404);
  }
  await row.destroy();
}

/**
 * Complete inspection flow:
 * 1. Persist result locally
 * 2. HTTP PUT extinguisher-service (lastInspectionDate, status)
 * 3. HTTP POST notification-service when result = fail
 */
/**
 * Distinct extinguishers assigned to the current inspector (open + recent work).
 * @param {object} user
 * @param {import('winston').Logger} logger
 */
async function listAssignedEquipment(user, logger) {
  const role = normalizeRole(user);
  if (role === roles.ADMIN) {
    const map = await integration.fetchExtinguisherMap(logger);
    return Array.from(map.values()).map((ext) => ({
      id: ext.id,
      serialNumber: ext.serialNumber,
      location: ext.location,
      building: ext.building,
      type: ext.type,
      status: ext.status,
      expiryDate: ext.expiryDate,
    }));
  }

  if (role !== roles.INSPECTOR) {
    throw new AppError('Forbidden', 403);
  }

  const rows = await Inspection.findAll({
    where: {
      inspectorId: user.id,
      status: { [Op.in]: ['scheduled', 'overdue', 'completed'] },
    },
    attributes: ['extinguisherId'],
    raw: true,
  });

  const ids = [
    ...new Set(
      rows.map((r) => String(r.extinguisherId || r.extinguisher_id)).filter(Boolean)
    ),
  ];
  if (!ids.length) {
    return [];
  }

  const map = await integration.fetchExtinguisherMap(logger);
  return ids
    .map((id) => map.get(id))
    .filter(Boolean)
    .map((ext) => ({
      id: ext.id,
      serialNumber: ext.serialNumber,
      location: ext.location,
      building: ext.building,
      type: ext.type,
      status: ext.status,
      expiryDate: ext.expiryDate,
    }));
}

async function completeInspection(id, body, user, logger) {
  const row = await Inspection.findByPk(id);
  if (!row) {
    throw new AppError('Inspection not found', 404);
  }

  assertInspectorAssignment(row, user);

  if (row.status === 'completed') {
    throw new AppError('Inspection is already completed', 400);
  }

  const normalizedResult = normalizeResult(body.result);
  const completedDate =
    typeof body.completedDate === 'string'
      ? body.completedDate.slice(0, 10)
      : new Date(body.completedDate).toISOString().slice(0, 10);

  const nextInspectionDate = body.nextInspectionDate || addSixMonths(completedDate);

  const extinguisher = await integration.fetchExtinguisher(logger, row.extinguisherId, user);

  await row.update({
    status: 'completed',
    result: normalizedResult,
    completedDate,
    findings: body.findings ?? row.findings,
    recommendations: body.recommendations ?? row.recommendations,
    nextInspectionDate,
  });

  let extinguisherStatus = 'active';
  if (normalizedResult === 'fail') {
    extinguisherStatus = 'maintenance';
  } else if (normalizedResult === 'needs_maintenance') {
    extinguisherStatus = 'pending_inspection';
  }

  await integration.updateExtinguisherAfterInspection(logger, row.extinguisherId, {
    lastInspectionDate: completedDate,
    nextInspectionDate,
    status: extinguisherStatus,
  });

  if (normalizedResult === 'fail') {
    try {
      await integration.sendInspectionFailedEmail(logger, {
        to: null,
        templateData: {
          serialNumber: extinguisher.serialNumber,
          inspectionId: row.id,
          completedDate,
          findings: body.findings,
          location: extinguisher.location,
        },
      });
    } catch (err) {
      logger.warn('inspection_failed notification failed', { inspectionId: id });
    }
  }

  if (normalizedResult === 'fail' || normalizedResult === 'needs_maintenance') {
    const existingPending = await MaintenanceLog.findOne({
      where: { extinguisherId: row.extinguisherId, status: 'pending' },
    });
    if (!existingPending) {
      await MaintenanceLog.create({
        extinguisherId: row.extinguisherId,
        customerId: extinguisher.customerId || null,
        inspectionId: row.id,
        serviceType: normalizedResult === 'fail' ? 'replacement' : 'recharge',
        status: 'pending',
        notes:
          body.findings ||
          `Follow-up maintenance required after inspection (${normalizedResult})`,
      });
    }
  }

  return serialize(row);
}

/** Full export for reporting-service and notification cron. */
async function listAllInternal() {
  const rows = await Inspection.findAll({ order: [['created_at', 'DESC']] });
  return rows.map(serialize);
}

/**
 * Marks scheduled inspections past due date as overdue (cron helper).
 * @returns {Promise<number>} rows updated
 */
async function markOverdueInspections() {
  const today = new Date().toISOString().slice(0, 10);

  const [count] = await Inspection.update(
    { status: 'overdue' },
    {
      where: {
        status: 'scheduled',
        scheduledDate: { [Op.lt]: today },
      },
    }
  );

  return count;
}

module.exports = {
  listInspections,
  listPending,
  listAssignedEquipment,
  getById,
  listByExtinguisher,
  scheduleInspection,
  updateInspection,
  deleteInspection,
  completeInspection,
  listAllInternal,
  markOverdueInspections,
  normalizeResult,
};
