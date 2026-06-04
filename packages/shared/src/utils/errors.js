/**
 * @file errors.js
 * Application error type and Express error-handling middleware.
 *
 * Throw `AppError` from controllers/services for expected failures (404, 403, etc.).
 * Pass unexpected errors to `next(err)`; `errorHandler` maps Joi, Sequelize, and
 * auth-related errors to consistent HTTP status codes and the FEMS JSON envelope.
 */

const { sendError } = require('./response');

/**
 * Operational error with an explicit HTTP status. Does not log as an unhandled crash
 * when caught by `errorHandler` (status < 500 unless `isOperational` is false).
 */
class AppError extends Error {
  /**
   * @param {string} message - Client-safe description
   * @param {number} [statusCode=500] - HTTP status to return
   * @param {object} [options]
   * @param {boolean} [options.isOperational=true] - True for expected business-rule failures
   * @param {Array<{ field?: string, message: string }>|null} [options.errors=null] - Field-level details
   */
  constructor(message, statusCode = 500, options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = options.isOperational !== false;
    this.errors = options.errors ?? null;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Maps a Joi validation error to 400 + field error array.
 * @param {import('joi').ValidationError} err
 * @returns {{ status: number, message: string, errors: Array<{ field: string, message: string }> }}
 */
function mapJoiError(err) {
  const errors = (err.details || []).map((detail) => ({
    field: detail.path?.join('.') || 'body',
    message: detail.message.replace(/"/g, ''),
  }));
  return {
    status: 400,
    message: 'Validation failed',
    errors,
  };
}

/**
 * Maps Sequelize validation / unique constraint errors to 400 or 409.
 * @param {Error} err
 * @returns {{ status: number, message: string, errors: Array<{ field: string, message: string }>|null }|null}
 */
function mapSequelizeError(err) {
  const name = err.name || '';

  if (name === 'SequelizeValidationError' || name === 'SequelizeUniqueConstraintError') {
    const errors = (err.errors || []).map((e) => ({
      field: e.path || 'field',
      message: e.message,
    }));
    const status = name === 'SequelizeUniqueConstraintError' ? 409 : 400;
    const message =
      name === 'SequelizeUniqueConstraintError' ? 'Resource already exists' : 'Validation failed';
    return { status, message, errors };
  }

  if (name === 'SequelizeForeignKeyConstraintError') {
    return { status: 400, message: 'Invalid reference to related resource', errors: null };
  }

  if (name === 'SequelizeDatabaseError') {
    return { status: 500, message: 'Database error', errors: null };
  }

  return null;
}

/**
 * Maps JWT / auth-style errors (jsonwebtoken, custom messages) to 401/403.
 * @param {Error} err
 * @returns {{ status: number, message: string, errors: null }|null}
 */
function mapAuthError(err) {
  const msg = (err.message || '').toLowerCase();
  const name = err.name || '';

  if (
    name === 'JsonWebTokenError' ||
    name === 'TokenExpiredError' ||
    name === 'NotBeforeError' ||
    msg.includes('jwt') ||
    msg.includes('token')
  ) {
    return { status: 401, message: 'Invalid or expired token', errors: null };
  }

  if (name === 'UnauthorizedError' || msg.includes('unauthorized')) {
    return { status: 401, message: err.message || 'Unauthorized', errors: null };
  }

  if (msg.includes('forbidden') || msg.includes('permission')) {
    return { status: 403, message: err.message || 'Forbidden', errors: null };
  }

  return null;
}

/**
 * Express error middleware — register last, after all routes.
 *
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const log = req.app?.locals?.logger;
  if (log?.error) {
    log.error(err.message, { stack: err.stack, path: req.path, method: req.method });
  } else {
    // eslint-disable-next-line no-console
    console.error('[errorHandler]', err);
  }

  if (err instanceof AppError) {
    return sendError(res, {
      status: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
  }

  if (err.isJoi || err.name === 'ValidationError') {
    const mapped = mapJoiError(err);
    return sendError(res, {
      status: mapped.status,
      message: mapped.message,
      errors: mapped.errors,
    });
  }

  const sequelizeMapped = mapSequelizeError(err);
  if (sequelizeMapped) {
    return sendError(res, {
      status: sequelizeMapped.status,
      message: sequelizeMapped.message,
      errors: sequelizeMapped.errors,
    });
  }

  const authMapped = mapAuthError(err);
  if (authMapped) {
    return sendError(res, {
      status: authMapped.status,
      message: authMapped.message,
    });
  }

  const status = err.status || err.statusCode || 500;
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return sendError(res, { status, message });
}

module.exports = {
  AppError,
  mapJoiError,
  mapSequelizeError,
  mapAuthError,
  errorHandler,
};
