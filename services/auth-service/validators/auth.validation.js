/**
 * @file auth.validation.js
 * Joi schemas for auth-service HTTP payloads.
 *
 * Password rules for TZW LTD: min 8, uppercase, number, special character.
 * Public register always forces role USER at service layer even if client sends admin.
 */

const Joi = require('joi');
const { createEmailSchema, roles } = require('@tzw-ltd/shared');
const { ALL_ROLES } = roles;

/** Strong password per security requirements. */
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

/** Lowercase only, must include @ ÔÇö see packages/shared/src/validations/email.js */
const emailSchema = createEmailSchema(Joi);

/**
 * POST /auth/register ÔÇö public signup has no phone field; role is forced to USER in service.
 */
const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(100).optional(),
  lastName: Joi.string().trim().min(2).max(100).optional(),
  fullName: Joi.string().trim().min(2).max(200).optional(),
  email: emailSchema,
  password: passwordSchema,
  role: Joi.string()
    .valid(...ALL_ROLES, 'user', 'admin', 'inspector', 'customer', 'administrator', 'employee')
    .optional(),
})
  .or('firstName', 'fullName')
  .custom((value, helpers) => {
    if (value.fullName && (!value.firstName || !value.lastName)) {
      const parts = value.fullName.trim().split(/\s+/);
      if (parts.length < 2) {
        return helpers.error('any.custom', { message: 'fullName must include first and last name' });
      }
      value.firstName = parts[0];
      value.lastName = parts.slice(1).join(' ');
    }
    if (!value.firstName || !value.lastName) {
      return helpers.error('any.custom', { message: 'firstName and lastName are required' });
    }
    return value;
  })
  .unknown(false);

/** POST /auth/login */
const loginSchema = Joi.object({
  email: emailSchema,
  password: Joi.string().required(),
}).unknown(false);

/** POST /auth/verify-login-otp ÔÇö second step of two-factor login */
const verifyLoginOtpSchema = Joi.object({
  email: emailSchema,
  code: Joi.string()
    .pattern(/^\d{6}$/)
    .required()
    .messages({ 'string.pattern.base': 'Code must be exactly 6 digits' }),
}).unknown(false);

/** POST /auth/refresh-token ÔÇö body or cookie may supply token */
const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().min(10).optional(),
}).unknown(false);

/** POST /auth/logout */
const logoutSchema = Joi.object({
  refreshToken: Joi.string().min(10).optional(),
}).unknown(false);

/** POST /auth/forgot-password */
const forgotPasswordSchema = Joi.object({
  email: emailSchema,
}).unknown(false);

/** POST /auth/reset-password */
const resetPasswordSchema = Joi.object({
  email: emailSchema,
  code: Joi.string()
    .pattern(/^\d{6}$/)
    .required()
    .messages({ 'string.pattern.base': 'Code must be exactly 6 digits' }),
  newPassword: passwordSchema,
}).unknown(false);

/** POST /auth/change-password */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: passwordSchema,
}).unknown(false);

module.exports = {
  registerSchema,
  loginSchema,
  verifyLoginOtpSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
};
