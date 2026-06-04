/**
 * @file maintenance.service.js
 * Business logic for maintenance_logs — technician logs and customer appointments.
 */

const { Op } = require('sequelize');
const { AppError, roles } = require('@tzw-ltd/shared');
const { MaintenanceLog, Inspection } = require('../models');
const integration = require('./integration.service');
const { ADMIN_ALERT_EMAIL } = require('../config/env');

function normalizeRole(user) {
  return String(user?.role || '').toUpperCase();
}

async function findLatestCompletedInspection(extinguisherId) {
  return Inspection.findOne({
    where: { extinguisherId, status: 'completed' },
    order: [['completed_date', 'DESC']],
  });
}

async function assertInspectedBeforeMaintenance(extinguisherId) {
  const count = await Inspection.count({
    where: { extinguisherId, status: 'completed' },
  });
  if (!count) {
    throw new AppError(
      'Maintenance can only be requested for equipment that has been inspected at least once',
      400
    );
  }
}

async function resolveInspectionForMaintenance(body) {
  if (body.inspectionId) {
    const row = await Inspection.findByPk(body.inspectionId);
    if (
      !row ||
      row.status !== 'completed' ||
      String(row.extinguisherId) !== String(body.extinguisherId)
    ) {
      throw new AppError('A valid completed inspection is required for this equipment', 400);
    }
    return row;
  }

  const row = await findLatestCompletedInspection(body.extinguisherId);
  if (!row) {
    throw new AppError('Log maintenance only for equipment with a completed inspection', 400);
  }
  return row;
}

async function completeLinkedMaintenanceWork(inspectionId, extinguisherId, user, logger) {
  const linked = await MaintenanceLog.findOne({
    where: {
      extinguisherId,
      status: { [Op.in]: ['pending', 'in_progress'] },
      [Op.or]: [{ inspectionId }, { inspectionId: null }],
    },
    order: [['created_at', 'DESC']],
  });

  if (linked) {
    await linked.update({
      status: 'completed',
      inspectionId: linked.inspectionId || inspectionId,
      maintenanceDate: new Date().toISOString().slice(0, 10),
    });
    return;
  }

  try {
    const extinguisher = await integration.fetchExtinguisher(logger, extinguisherId, user);
    if (extinguisher.status === 'maintenance') {
      await integration.updateExtinguisherAfterInspection(logger, extinguisherId, {
        status: 'active',
      });
    }
  } catch (err) {
    logger.warn('extinguisher status sync after maintenance log failed', {
      extinguisherId,
      message: err.message,
    });
  }
}

async function assertInspectorAssignedToEquipment(extinguisherId, user) {
  if (String(user?.role || '').toUpperCase() !== roles.INSPECTOR) return;
  const count = await Inspection.count({
    where: { extinguisherId, inspectorId: user.id },
  });
  if (!count) {
    throw new AppError('You are not assigned to this extinguisher', 403);
  }
}

function serialize(instance) {
  return instance.toSafeJSON();
}

/**
 * Attaches serialNumber/location from extinguisher-service for UI tables.
 * @param {object[]} records
 * @param {Map<string, object>} extinguisherMap
 */
function attachExtinguisherFields(records, extinguisherMap) {
  if (!extinguisherMap?.size) return records;
  return records.map((row) => {
    const ext = extinguisherMap.get(String(row.extinguisherId));
    if (!ext) return row;
    return {
      ...row,
      serialNumber: ext.serialNumber ?? null,
      location: ext.location ?? ext.building ?? null,
    };
  });
}

async function enrichMaintenanceRecords(records, logger) {
  if (!records.length) return records;
  const map = await integration.fetchExtinguisherMap(logger);
  return attachExtinguisherFields(records, map);
}

/**
 * Paginated maintenance list — optional customerId filter via extinguisher HTTP
 * or direct customer_id column on appointment rows.
 */
async function listMaintenance({
  page,
  limit,
  offset,
  customerId,
  extinguisherId,
  status,
  sortBy,
  order,
  user,
  logger,
}) {
  const where = {};

  if (status) where.status = status;
  if (extinguisherId) where.extinguisherId = extinguisherId;

  if (customerId) {
    const extinguishers = await integration.listExtinguishersForCustomer(
      logger,
      customerId,
      user
    );
    const ids = extinguishers.map((e) => e.id);

    const orClause = [{ customerId }];
    if (ids.length) {
      orClause.push({ extinguisherId: { [Op.in]: ids } });
    }
    where[Op.or] = orClause;
  }

  const sortField =
    sortBy === 'scheduledDate'
      ? 'scheduled_date'
      : sortBy === 'maintenanceDate'
        ? 'maintenance_date'
        : 'created_at';

  const { rows, count } = await MaintenanceLog.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sortField, order]],
  });

  const serialized = rows.map(serialize);
  const records = await enrichMaintenanceRecords(serialized, logger);

  return {
    records,
    total: count,
    page,
    limit,
  };
}

async function getById(id) {
  const row = await MaintenanceLog.findByPk(id);
  if (!row) {
    throw new AppError('Maintenance record not found', 404);
  }
  return serialize(row);
}

async function listByExtinguisher(extinguisherId) {
  const rows = await MaintenanceLog.findAll({
    where: { extinguisherId },
    order: [['created_at', 'DESC']],
  });
  return rows.map(serialize);
}

/**
 * Inspector creates a maintenance log after field work (POST /maintenance).
 */
async function logMaintenance(body, user, logger) {
  await assertInspectorAssignedToEquipment(body.extinguisherId, user);
  await integration.fetchExtinguisher(logger, body.extinguisherId, user);

  const inspection = await resolveInspectionForMaintenance(body);
  const status = body.status || 'completed';

  const row = await MaintenanceLog.create({
    extinguisherId: body.extinguisherId,
    inspectionId: inspection.id,
    technicianId: user.id,
    actionTaken: body.actionTaken,
    maintenanceDate: body.maintenanceDate,
    issuesIdentified: body.issuesIdentified || null,
    partsReplaced: body.partsReplaced || null,
    cost: body.cost ?? null,
    notes: body.notes || null,
    status,
    nextMaintenanceDate: body.nextMaintenanceDate || null,
    serviceType: body.serviceType || null,
  });

  if (status === 'completed') {
    await completeLinkedMaintenanceWork(inspection.id, body.extinguisherId, user, logger);
  }

  return serialize(row);
}

/**
 * Customer appointment request (POST /maintenance/appointments).
 * Validates extinguisher ownership via HTTP and sends schedule notification.
 */
async function createAppointment(body, user, logger) {
  const role = normalizeRole(user);
  if (role === roles.USER && body.customerId !== user.id) {
    throw new AppError('You can only request maintenance for your own account', 403);
  }

  const extinguisher = await integration.fetchExtinguisher(logger, body.extinguisherId, user);

  if (!extinguisher.customerId || extinguisher.customerId !== body.customerId) {
    throw new AppError('Extinguisher is not registered to this customer', 403);
  }

  await assertInspectedBeforeMaintenance(body.extinguisherId);

  const existingPending = await MaintenanceLog.findOne({
    where: { extinguisherId: body.extinguisherId, status: 'pending' },
  });
  if (existingPending) {
    throw new AppError('A pending maintenance request already exists for this extinguisher', 409);
  }

  const latestInspection = await findLatestCompletedInspection(body.extinguisherId);

  const row = await MaintenanceLog.create({
    extinguisherId: body.extinguisherId,
    customerId: body.customerId,
    inspectionId: latestInspection?.id || null,
    serviceType: body.type,
    scheduledDate: body.scheduledDate,
    notes: body.technicianNotes || null,
    status: 'pending',
  });

  const recipient = user.email || ADMIN_ALERT_EMAIL;
  try {
    await integration.sendMaintenanceScheduledEmail(logger, {
      to: recipient,
      templateData: {
        type: body.type,
        scheduledDate: body.scheduledDate,
        serialNumber: extinguisher.serialNumber,
      },
    });
  } catch (err) {
    logger.warn('maintenance appointment notification failed', { id: row.id });
  }

  return serialize(row);
}

async function listAllInternal() {
  const rows = await MaintenanceLog.findAll({ order: [['created_at', 'DESC']] });
  return rows.map(serialize);
}

/**
 * Customer portal — assigned extinguishers that have at least one completed inspection.
 */
async function listEligibleEquipment(user, logger) {
  const customerId = user.id;
  const extinguishers = await integration.listExtinguishersForCustomer(
    logger,
    customerId,
    user
  );
  const ids = extinguishers.map((e) => e.id);
  if (!ids.length) {
    return { equipment: [] };
  }

  const inspections = await Inspection.findAll({
    where: { extinguisherId: { [Op.in]: ids }, status: 'completed' },
    order: [['completed_date', 'DESC']],
  });

  const latestByExt = new Map();
  for (const insp of inspections) {
    const key = String(insp.extinguisherId);
    if (!latestByExt.has(key)) {
      latestByExt.set(key, {
        id: insp.id,
        result: insp.result,
        completedDate: insp.completedDate,
        status: insp.status,
        findings: insp.findings,
      });
    }
  }

  const pendingRows = await MaintenanceLog.findAll({
    where: { extinguisherId: { [Op.in]: ids }, status: 'pending' },
  });
  const pendingByExt = new Map(
    pendingRows.map((m) => [String(m.extinguisherId), serialize(m)])
  );

  const equipment = extinguishers
    .filter((ext) => latestByExt.has(String(ext.id)))
    .map((ext) => {
      const extId = String(ext.id);
      const pending = pendingByExt.get(extId) || null;
      return {
        id: ext.id,
        serialNumber: ext.serialNumber,
        location: ext.location,
        building: ext.building,
        type: ext.type,
        status: ext.status,
        latestInspection: latestByExt.get(extId),
        canRequestMaintenance: !pending,
        pendingMaintenance: pending,
      };
    });

  return { equipment };
}

module.exports = {
  listMaintenance,
  getById,
  listByExtinguisher,
  logMaintenance,
  createAppointment,
  listAllInternal,
  listEligibleEquipment,
};
