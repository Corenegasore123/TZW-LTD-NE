/**
 * @file user.service.js
 * Business logic for UserProfile CRUD — no HTTP concerns here.
 */

const { Op } = require('sequelize');
const { AppError, roles } = require('@tzw-ltd/shared');
const { UserProfile } = require('../models');
const integrationService = require('./integration.service');

/**
 * Maps a Sequelize instance to the public API JSON shape.
 * @param {import('../models/UserProfile')} instance
 * @returns {object}
 */
function serialize(instance) {
  return instance.toSafeJSON();
}

/**
 * Paginated directory for administrators.
 *
 * @param {object} options
 * @param {number} options.page
 * @param {number} options.limit
 * @param {number} options.offset
 * @param {string} [options.search]
 * @param {string} [options.role]
 * @returns {Promise<{ rows: object[], total: number }>}
 */
async function listProfiles({ page, limit, offset, search, role }) {
  const where = {};

  if (role) {
    where.role = String(role).toUpperCase();
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    where[Op.or] = [
      { fullName: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
      { phone: { [Op.iLike]: term } },
    ];
  }

  const { rows, count } = await UserProfile.findAndCountAll({
    where,
    limit,
    offset,
    order: [['full_name', 'ASC']],
  });

  return {
    rows: rows.map(serialize),
    total: count,
    page,
    limit,
  };
}

/**
 * Fetch profile by primary key (includes soft-deleted only when paranoid: false).
 * @param {string} id
 * @param {object} [options]
 * @param {boolean} [options.paranoid=true]
 * @returns {Promise<object>}
 */
async function getProfileById(id, options = {}) {
  const profile = await UserProfile.findByPk(id, {
    paranoid: options.paranoid !== false,
  });

  if (!profile) {
    throw new AppError('User profile not found', 404);
  }

  return serialize(profile);
}

/**
 * Resolve the authenticated user's profile from gateway x-user-id.
 * @param {string} userId
 * @returns {Promise<object>}
 */
async function getMyProfile(userId) {
  return getProfileById(userId);
}

/**
 * Creates a profile row (internal registration hook).
 * @param {object} payload
 * @returns {Promise<object>}
 */
async function createProfileInternal(payload) {
  const existing = await UserProfile.findByPk(payload.id, { paranoid: false });
  if (existing) {
    throw new AppError('User profile already exists', 409);
  }

  const profile = await UserProfile.create({
    id: payload.id,
    email: payload.email,
    fullName: payload.fullName,
    phone: payload.phone || null,
    role: payload.role || roles.USER,
  });

  return serialize(profile);
}

/**
 * Updates profile fields with role-based field restrictions.
 *
 * @param {string} id
 * @param {object} updates
 * @param {object} actor - req.user from gatewayAuth
 * @returns {Promise<object>}
 */
async function updateProfile(id, updates, actor) {
  const profile = await UserProfile.findByPk(id);
  if (!profile) {
    throw new AppError('User profile not found', 404);
  }

  const isAdmin = String(actor.role).toUpperCase() === roles.ADMIN;
  const patch = {};

  if (updates.fullName !== undefined) patch.fullName = updates.fullName;
  if (updates.phone !== undefined) patch.phone = updates.phone || null;

  if (isAdmin) {
    if (updates.role !== undefined) patch.role = updates.role;
    if (updates.email !== undefined) patch.email = updates.email;
  } else if (updates.role !== undefined || updates.email !== undefined) {
    throw new AppError('Only administrators may change email or role', 403);
  }

  await profile.update(patch);
  return serialize(profile);
}

/**
 * Permanently deletes profile and auth credentials. Admin-only at route layer.
 * @param {string} id
 * @param {import('winston').Logger} logger
 * @returns {Promise<void>}
 */
async function deleteProfile(id, logger) {
  const profile = await UserProfile.findByPk(id, { paranoid: false });
  if (!profile) {
    throw new AppError('User profile not found', 404);
  }

  try {
    await integrationService.deleteAuthUser(logger, id);
  } catch (err) {
    const status = err.response?.status;
    if (status !== 404) {
      throw new AppError('Could not delete auth account', status && status < 500 ? status : 503);
    }
  }

  await profile.destroy({ force: true });
}

module.exports = {
  listProfiles,
  getProfileById,
  getMyProfile,
  createProfileInternal,
  updateProfile,
  deleteProfile,
};
