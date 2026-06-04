/**
 * @file extinguisher.service.js
 * Business logic for Extinguisher CRUD, filters, and bulk expiry maintenance.
 */

const { Op } = require('sequelize');
const { AppError } = require('@tzw-ltd/shared');
const { roles } = require('@tzw-ltd/shared');
const { Extinguisher } = require('../models');
const { applyAutoLogic, isExpired, isExpiringSoon } = require('../utils/statusLogic');
const { EXPIRING_SOON_DAYS } = require('../config/env');

/**
 * @param {import('../models/Extinguisher')} instance
 * @returns {object}
 */
function serialize(instance) {
  return instance.toSafeJSON();
}

/**
 * Maps API body fields to Sequelize column names / shapes.
 * @param {object} body
 * @returns {object}
 */
function mapBodyToRow(body) {
  return {
    serialNumber: body.serialNumber,
    productCode: body.productCode ?? null,
    location: body.storageLocation || body.location || 'Main warehouse',
    building: body.building ?? null,
    floor: body.floor ?? null,
    type: body.type,
    size: body.size ?? null,
    capacity: body.capacity ?? null,
    manufacturerName: body.manufacturer ?? body.manufacturerName ?? null,
    installationDate: body.installationDate ?? null,
    lastInspectionDate: body.lastInspectionDate ?? null,
    expiryDate: body.expiryDate,
    notes: body.notes ?? null,
    stockQty: body.stockQty ?? 0,
    price: body.price ?? null,
    isInventory: Boolean(body.isInventory),
    customerId: body.customerId ?? null,
    status: body.status,
  };
}

/**
 * Builds Sequelize where clause from list query and authenticated user.
 * @param {object} query
 * @param {object|null} user
 * @returns {object}
 */
function buildListWhere(query, user) {
  const where = {};

  if (query.inventoryOnly === true || query.inventoryOnly === 'true') {
    where.isInventory = true;
  }

  const catalogQuery = query.catalog === true || query.catalog === 'true';
  const isEndUser = user?.role === roles.USER;

  if (catalogQuery && isEndUser) {
    // User portal: all administrator-registered extinguishers (no customer filter)
  } else if (catalogQuery) {
    where.isInventory = true;
    where.stockQty = { [Op.gt]: 0 };
    where.status = { [Op.in]: ['in_stock', 'active'] };
  } else if (isEndUser) {
    where.customerId = user.id;
    where.isInventory = false;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.type) {
    where.type = query.type;
  }

  if (query.location) {
    where.location = { [Op.iLike]: `%${query.location}%` };
  }

  if (query.building) {
    where.building = { [Op.iLike]: `%${query.building}%` };
  }

  if (query.customerId) {
    where.customerId = query.customerId;
  }

  if (query.assigned === 'true' || query.assigned === true) {
    where.customerId = { [Op.ne]: null };
  } else if (query.assigned === 'false' || query.assigned === false) {
    where.customerId = null;
  }

  if (query.search && String(query.search).trim()) {
    const term = `%${String(query.search).trim()}%`;
    where[Op.or] = [
      { serialNumber: { [Op.iLike]: term } },
      { productCode: { [Op.iLike]: term } },
      { location: { [Op.iLike]: term } },
      { building: { [Op.iLike]: term } },
      { manufacturerName: { [Op.iLike]: term } },
    ];
  }

  return where;
}

/**
 * Paginated list with optional filters.
 * @param {object} options
 * @returns {Promise<{ rows: object[], total: number, page: number, limit: number }>}
 */
async function listExtinguishers({ page, limit, offset, query, user, sortBy, order }) {
  const where = buildListWhere(query, user);
  const sortField = sortBy === 'expiryDate' ? 'expiry_date' : 'created_at';
  const sortOrder = String(order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const { rows, count } = await Extinguisher.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sortField, sortOrder]],
  });

  return {
    rows: rows.map(serialize),
    total: count,
    page,
    limit,
  };
}

/**
 * All non-deleted rows for reporting-service internal aggregation.
 * @returns {Promise<object[]>}
 */
async function listAllInternal() {
  const rows = await Extinguisher.findAll({
    order: [['created_at', 'DESC']],
  });
  return rows.map(serialize);
}

/**
 * Units with status expired OR expiry date before today.
 * @param {object} pagination
 * @returns {Promise<{ rows: object[], total: number, page: number, limit: number }>}
 */
async function listExpired({ page, limit, offset }) {
  const today = new Date().toISOString().slice(0, 10);
  const where = {
    [Op.or]: [
      { status: 'expired' },
      { expiryDate: { [Op.lt]: today } },
    ],
  };

  const { rows, count } = await Extinguisher.findAndCountAll({
    where,
    limit,
    offset,
    order: [['expiry_date', 'ASC']],
  });

  return { rows: rows.map(serialize), total: count, page, limit };
}

/**
 * Units expiring within EXPIRING_SOON_DAYS (default 30).
 * @param {object} pagination
 * @returns {Promise<{ rows: object[], total: number, page: number, limit: number }>}
 */
async function listExpiringSoon({ page, limit, offset }) {
  const today = new Date();
  const horizon = new Date(today);
  horizon.setDate(horizon.getDate() + EXPIRING_SOON_DAYS);
  const todayStr = today.toISOString().slice(0, 10);
  const horizonStr = horizon.toISOString().slice(0, 10);

  const where = {
    expiryDate: {
      [Op.gte]: todayStr,
      [Op.lte]: horizonStr,
    },
    status: { [Op.notIn]: ['expired', 'decommissioned'] },
  };

  const { rows, count } = await Extinguisher.findAndCountAll({
    where,
    limit,
    offset,
    order: [['expiry_date', 'ASC']],
  });

  return { rows: rows.map(serialize), total: count, page, limit };
}

/**
 * @param {string} id
 * @returns {Promise<object>}
 */
async function getById(id) {
  const row = await Extinguisher.findByPk(id);
  if (!row) {
    throw new AppError('Extinguisher not found', 404);
  }
  return serialize(row);
}

/**
 * @param {object} body
 * @param {object} user
 * @returns {Promise<object>}
 */
async function createExtinguisher(body, user) {
  const existing = await Extinguisher.findOne({
    where: { serialNumber: body.serialNumber },
  });
  if (existing) {
    throw new AppError('Serial number already registered', 409);
  }

  let payload = mapBodyToRow(body);
  payload.createdBy = user?.id ?? null;

  const role = String(user?.role || '').toUpperCase();
  if (role === roles.ADMIN && !payload.customerId) {
    if (body.status === 'in_stock' || body.isInventory === true) {
      payload.isInventory = true;
    } else if (body.isInventory !== undefined) {
      payload.isInventory = Boolean(body.isInventory);
    } else {
      payload.isInventory = false;
    }
  }

  payload = applyAutoLogic(payload, { isCreate: true });

  const row = await Extinguisher.create(payload);
  return serialize(row);
}

/**
 * @param {string} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function updateExtinguisher(id, body) {
  const row = await Extinguisher.findByPk(id);
  if (!row) {
    throw new AppError('Extinguisher not found', 404);
  }

  const mapped = mapBodyToRow({ ...row.toSafeJSON(), ...body });
  const merged = {
    ...row.get({ plain: true }),
    ...mapped,
    isInventory: body.isInventory !== undefined ? Boolean(body.isInventory) : row.isInventory,
    lastInspectionDate:
      body.lastInspectionDate !== undefined
        ? body.lastInspectionDate
        : row.lastInspectionDate,
  };

  const payload = applyAutoLogic(merged);

  await row.update(payload);
  return serialize(row);
}

/**
 * Internal sync after inspection-service completes a field visit.
 * @param {string} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function updateComplianceFromInspection(id, body) {
  const row = await Extinguisher.findByPk(id);
  if (!row) {
    throw new AppError('Extinguisher not found', 404);
  }

  const merged = {
    ...row.get({ plain: true }),
    lastInspectionDate: body.lastInspectionDate,
    nextInspectionDate: body.nextInspectionDate ?? row.nextInspectionDate,
    status: body.status,
  };

  const payload = applyAutoLogic(merged);
  await row.update({
    lastInspectionDate: payload.lastInspectionDate,
    nextInspectionDate: payload.nextInspectionDate,
    status: payload.status,
  });

  return serialize(row);
}

/**
 * Soft-delete by primary key (admin only at route layer).
 * @param {string} id
 * @returns {Promise<void>}
 */
async function softDelete(id) {
  const row = await Extinguisher.findByPk(id);
  if (!row) {
    throw new AppError('Extinguisher not found', 404);
  }
  await row.destroy();
}

/**
 * Links a deployed extinguisher to an end-user account (admin action).
 * Pass customerId null to remove the link.
 *
 * @param {string} id - Extinguisher UUID
 * @param {string|null} customerId - End-user profile UUID
 * @returns {Promise<object>}
 */
async function assignToCustomer(id, customerId) {
  const row = await Extinguisher.findByPk(id);
  if (!row) {
    throw new AppError('Extinguisher not found', 404);
  }

  const merged = {
    ...row.get({ plain: true }),
    customerId: customerId || null,
  };

  if (customerId) {
    merged.isInventory = false;
    merged.stockQty = 0;
  }

  const payload = applyAutoLogic(merged);
  await row.update({
    customerId: payload.customerId,
    isInventory: payload.isInventory,
    stockQty: payload.stockQty,
    status: payload.status,
  });

  return serialize(row);
}

/**
 * Daily cron: mark rows expired when expiryDate < today; refresh expiring_soon/active.
 * @returns {Promise<{ expired: number, updated: number }>}
 */
async function markExpiredBatch() {
  const rows = await Extinguisher.findAll();
  let expired = 0;
  let updated = 0;

  for (const row of rows) {
    const plain = row.get({ plain: true });
    const nextStatus = applyAutoLogic(plain).status;

    if (nextStatus !== plain.status) {
      await row.update({ status: nextStatus });
      updated += 1;
      if (nextStatus === 'expired') {
        expired += 1;
      }
    } else if (isExpired(plain.expiryDate) && plain.status !== 'expired') {
      await row.update({ status: 'expired' });
      expired += 1;
      updated += 1;
    } else if (isExpiringSoon(plain.expiryDate) && !plain.isInventory && plain.status === 'active') {
      await row.update({ status: 'expiring_soon' });
      updated += 1;
    }
  }

  return { expired, updated };
}

module.exports = {
  serialize,
  listExtinguishers,
  listAllInternal,
  listExpired,
  listExpiringSoon,
  getById,
  createExtinguisher,
  updateExtinguisher,
  assignToCustomer,
  updateComplianceFromInspection,
  softDelete,
  markExpiredBatch,
};
