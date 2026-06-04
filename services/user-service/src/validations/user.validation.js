/**
 * @file user.validation.js
 * Joi schemas for user-service HTTP payloads and query strings.
 *
 * Role values must match @tzw-ltd/shared ALL_ROLES enum strings.
 */

const Joi = require('joi');
const { createEmailSchema, roles } = require('@tzw-ltd/shared');
const { ALL_ROLES } = roles;

/** UUID v4 pattern used for profile ids (auth user ids). */
const uuidSchema = Joi.string().uuid({ version: 'uuidv4' });

/** Shared role enum validator. */
const roleSchema = Joi.string()
  .uppercase()
  .valid(...ALL_ROLES);

/**
 * Query string for GET /users (admin paginated list).
 */
const listUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  search: Joi.string().trim().max(100).optional().allow(''),
  role: roleSchema.optional(),
}).unknown(false);

/**
 * Body for POST /users/internal — called by auth-service on register.
 */
const createInternalBodySchema = Joi.object({
  id: uuidSchema.required(),
  email: createEmailSchema(Joi),
  fullName: Joi.string().trim().min(2).max(200).required(),
  phone: Joi.string().trim().max(30).allow(null, '').optional(),
  role: roleSchema.default('USER'),
}).unknown(false);

/**
 * Body for PUT /users/:id — admins may set role; self may only update name/phone.
 */
const updateUserBodySchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(200).optional(),
  phone: Joi.string().trim().max(30).allow(null, '').optional(),
  role: roleSchema.optional(),
  email: createEmailSchema(Joi, { required: false }),
}).min(1)
  .unknown(false);

/** Route param :id */
const userIdParamSchema = Joi.object({
  id: uuidSchema.required(),
}).unknown(false);

module.exports = {
  listUsersQuerySchema,
  createInternalBodySchema,
  updateUserBodySchema,
  userIdParamSchema,
};
