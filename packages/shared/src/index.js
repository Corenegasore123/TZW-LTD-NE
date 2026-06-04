/**
 * @file index.js
 * Public entry point for @tzw-ltd/shared — re-exports all modules used by FEMS microservices.
 *
 * Import examples:
 *   const { sendSuccess, AppError, gatewayAuth, roles } = require('@tzw-ltd/shared');
 *   const { createLogger } = require('@tzw-ltd/shared').logger;
 */

/** Standard API response envelope helpers */
const response = require('./utils/response');

/** Winston logger factory */
const logger = require('./utils/logger');

/** Pagination query parsing and metadata */
const pagination = require('./utils/pagination');

/** AppError and Express errorHandler */
const errors = require('./utils/errors');

/** Axios client for inter-service HTTP */
const internalHttp = require('./utils/internalHttp');

/** Role string constants */
const roles = require('./constants/roles');

/** Email validation helpers (Joi + plain assert) */
const emailValidation = require('./validations/email');

/** Trust gateway identity headers */
const gatewayAuth = require('./middleware/gatewayAuth');

/** Role-based route protection */
const roleGuard = require('./middleware/roleGuard');

/** express-rate-limit factory */
const rateLimit = require('./middleware/rateLimit');

/** Helmet + CORS for gateway origin */
const security = require('./middleware/security');

module.exports = {
  // response.js
  sendSuccess: response.sendSuccess,
  sendError: response.sendError,
  buildPagination: response.buildPagination,

  // logger.js
  createLogger: logger.createLogger,
  LOGS_DIR: logger.LOGS_DIR,

  // pagination.js
  parsePaginationQuery: pagination.parsePaginationQuery,
  buildPaginationMeta: pagination.buildPaginationMeta,
  DEFAULT_LIMIT: pagination.DEFAULT_LIMIT,
  MAX_LIMIT: pagination.MAX_LIMIT,
  DEFAULT_PAGE: pagination.DEFAULT_PAGE,

  // errors.js
  AppError: errors.AppError,
  errorHandler: errors.errorHandler,
  mapJoiError: errors.mapJoiError,
  mapSequelizeError: errors.mapSequelizeError,
  mapAuthError: errors.mapAuthError,

  // internalHttp.js
  createInternalHttpClient: internalHttp.createInternalHttpClient,
  withUserHeaders: internalHttp.withUserHeaders,

  // constants/roles.js
  roles,

  // validations/email.js
  assertEmailFormat: emailValidation.assertEmailFormat,
  createEmailSchema: emailValidation.createEmailSchema,
  EMAIL_FORMAT_RE: emailValidation.EMAIL_FORMAT_RE,

  // middleware/gatewayAuth.js
  gatewayAuth: gatewayAuth.gatewayAuth,
  HEADER_USER_ID: gatewayAuth.HEADER_USER_ID,
  HEADER_USER_ROLE: gatewayAuth.HEADER_USER_ROLE,
  HEADER_USER_EMAIL: gatewayAuth.HEADER_USER_EMAIL,

  // middleware/roleGuard.js
  roleGuard: roleGuard.roleGuard,

  // middleware/rateLimit.js
  createRateLimiter: rateLimit.createRateLimiter,

  // middleware/security.js
  createHelmetMiddleware: security.createHelmetMiddleware,
  createCorsMiddleware: security.createCorsMiddleware,
  securityMiddleware: security.securityMiddleware,
  DEFAULT_CORS_ORIGIN: security.DEFAULT_ORIGIN,

  // Namespaced re-exports for granular imports
  response,
  logger,
  pagination,
  errors,
  internalHttp,
  gatewayAuthMiddleware: gatewayAuth,
  roleGuardMiddleware: roleGuard,
  rateLimitMiddleware: rateLimit,
  securityMiddlewareModule: security,
};
