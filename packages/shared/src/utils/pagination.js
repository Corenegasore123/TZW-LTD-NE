/**
 * @file pagination.js
 * Query-string parsing and metadata builders for list endpoints.
 *
 * FEMS list APIs accept `page` and `limit` query params and return pagination
 * inside the standard envelope: `{ success, message, data, pagination }`.
 */

/** Default page size when the client omits `limit`. */
const DEFAULT_LIMIT = 10;

/** Maximum allowed page size to prevent expensive unbounded queries. */
const MAX_LIMIT = 100;

/** First page index used across FEMS (1-based, not zero-based). */
const DEFAULT_PAGE = 1;

/**
 * Parses `page` and `limit` from Express `req.query` with sane bounds.
 *
 * @param {import('express').Request['query']} query - Typically `req.query`
 * @param {object} [options]
 * @param {number} [options.defaultLimit=10] - Fallback when `limit` is missing or invalid
 * @param {number} [options.maxLimit=100] - Hard cap on `limit`
 * @param {number} [options.defaultPage=1] - Fallback when `page` is missing or invalid
 * @returns {{ page: number, limit: number, offset: number }}
 *   - `page`: 1-based page number
 *   - `limit`: rows per page (clamped)
 *   - `offset`: Sequelize/SQL OFFSET (`(page - 1) * limit`)
 */
function parsePaginationQuery(query = {}, options = {}) {
  const defaultLimit = options.defaultLimit ?? DEFAULT_LIMIT;
  const maxLimit = options.maxLimit ?? MAX_LIMIT;
  const defaultPage = options.defaultPage ?? DEFAULT_PAGE;

  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : defaultPage;

  let limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.floor(rawLimit) : defaultLimit;
  if (limit > maxLimit) {
    limit = maxLimit;
  }

  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Builds the `pagination` object attached to successful list responses.
 *
 * @param {object} params
 * @param {number} params.total - Total matching rows (not just current page length)
 * @param {number} params.page - Current 1-based page
 * @param {number} params.limit - Page size used for this request
 * @returns {{ total: number, page: number, limit: number, totalPages: number }}
 */
function buildPaginationMeta({ total, page, limit }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safePage = Math.max(1, Number(page) || DEFAULT_PAGE);
  const safeLimit = Math.max(1, Number(limit) || DEFAULT_LIMIT);
  const totalPages = safeLimit > 0 ? Math.max(1, Math.ceil(safeTotal / safeLimit)) : 1;

  return {
    total: safeTotal,
    page: safePage,
    limit: safeLimit,
    totalPages,
  };
}

module.exports = {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  DEFAULT_PAGE,
  parsePaginationQuery,
  buildPaginationMeta,
};
