/**
 * @file admin.validation.js
 * Joi schemas for admin-only auth routes.
 */

const Joi = require('joi');
const { createEmailSchema, roles } = require('@tzw-ltd/shared');

const emailSchema = createEmailSchema(Joi);

const passwordSchema = Joi.string()
  .min(8)
  .max(128)
  .pattern(/[a-z]/, 'lowercase letter')
  .pattern(/[A-Z]/, 'uppercase letter')
  .pattern(/\d/, 'number')
  .pattern(/[^A-Za-z0-9]/, 'special character')
  .required()
  .messages({
    'string.pattern.name': 'Password must contain at least one {#name}',
  });

/** POST /auth/admin/staff */
const createStaffSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(100).required(),
  lastName: Joi.string().trim().min(1).max(100).required(),
  email: emailSchema,
  password: passwordSchema,
  role: Joi.string().valid(roles.ADMIN, roles.INSPECTOR, roles.USER).required(),
  phone: Joi.string().trim().max(30).allow('', null).optional(),
});

module.exports = {
  createStaffSchema,
};
