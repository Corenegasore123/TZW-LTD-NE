/**
 * @file staff.service.js
 * Admin-created staff accounts (INSPECTOR / ADMIN).
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { AppError, roles } = require('@tzw-ltd/shared');
const { AuthUser } = require('../models');
const integrationService = require('./integration.service');
const { BCRYPT_ROUNDS } = require('../config/env');

const ADMIN_CREATABLE_ROLES = [roles.ADMIN, roles.INSPECTOR, roles.USER];

/**
 * Creates an inspector or admin account and provisions user-service profile.
 * @param {import('winston').Logger} logger
 * @param {object} input
 */
async function createStaffAccount(logger, input) {
  const email = input.email.trim().toLowerCase();
  const role = String(input.role).toUpperCase();

  if (!ADMIN_CREATABLE_ROLES.includes(role)) {
    throw new AppError('role must be ADMIN, INSPECTOR, or USER', 400);
  }

  const existing = await AuthUser.findOne({ where: { email } });
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const userId = uuidv4();

  const user = await AuthUser.create({
    id: userId,
    email,
    passwordHash,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: input.phone?.trim() || null,
    role,
    isActive: true,
    isVerified: true,
  });

  try {
    await integrationService.createUserProfile(logger, {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      phone: user.phone,
    });
  } catch (err) {
    await user.destroy();
    logger.error('Failed to create staff profile via user-service', { err: err.message });
    throw new AppError('Staff account could not be completed', 503);
  }

  try {
    await integrationService.sendWelcomeEmail(logger, user.email, user.firstName);
  } catch (err) {
    logger.warn('Welcome email failed — staff still created', { err: err.message });
  }

  return user;
}

module.exports = {
  createStaffAccount,
};
