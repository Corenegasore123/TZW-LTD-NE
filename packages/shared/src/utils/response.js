/**
 * @file response.js
 * Standard HTTP response helpers for FEMS microservices.
 *
 * Every JSON API response uses the same envelope shape so the React frontend
 * and gateway can parse outcomes consistently:
 *
 * ```json
 * {
 *   "success": true,
 *   "message": "Human-readable summary",
 *   "data": { ... },
 *   "pagination": { "total", "page", "limit", "totalPages" }
 * }
 * ```
 *
 * On errors, `success` is false, `data` is typically null, and optional
 * `errors` may appear for field-level validation (see errorHandler).
 */

const { buildPaginationMeta } = require('./pagination');

/**
 * Sends a successful JSON response with the FEMS envelope.
 *
 * @param {import('express').Response} res - Express response object
 * @param {object} [options]
 * @param {number} [options.status=200] - HTTP status code (201 for creates, etc.)
 * @param {string} [options.message='Success'] - Short message for clients and logs
 * @param {*} [options.data=null] - Payload (object, array, or primitive)
 * @param {object|null} [options.pagination=null] - List metadata; omit for non-list routes
 * @returns {import('express').Response}
 */
function sendSuccess(res, options = {}) {
  const status = options.status ?? 200;
  const message = options.message ?? 'Success';
  const data = options.data !== undefined ? options.data : null;
  const pagination = options.pagination ?? null;

  const body = {
    success: true,
    message,
    data,
    pagination,
  };

  return res.status(status).json(body);
}

/**
 * Sends an error JSON response with the FEMS envelope.
 *
 * @param {import('express').Response} res - Express response object
 * @param {object} [options]
 * @param {number} [options.status=500] - HTTP status (4xx client, 5xx server)
 * @param {string} [options.message='An error occurred'] - Safe message for end users
 * @param {*} [options.data=null] - Optional extra context (usually null)
 * @param {Array<{ field?: string, message: string }>|null} [options.errors=null] - Field errors for forms
 * @returns {import('express').Response}
 */
function sendError(res, options = {}) {
  const status = options.status ?? 500;
  const message = options.message ?? 'An error occurred';
  const data = options.data !== undefined ? options.data : null;
  const errors = options.errors ?? null;

  const body = {
    success: false,
    message,
    data,
    pagination: null,
  };

  if (errors) {
    body.errors = errors;
  }

  return res.status(status).json(body);
}

/**
 * Convenience wrapper: builds pagination metadata and returns it for `sendSuccess`.
 * Use after a COUNT query + paged SELECT in list handlers.
 *
 * @param {object} params
 * @param {number} params.total - Total row count matching filters
 * @param {number} params.page - Current page from parsePaginationQuery
 * @param {number} params.limit - Page size from parsePaginationQuery
 * @returns {{ total: number, page: number, limit: number, totalPages: number }}
 */
function buildPagination(params) {
  return buildPaginationMeta(params);
}

module.exports = {
  sendSuccess,
  sendError,
  buildPagination,
};
