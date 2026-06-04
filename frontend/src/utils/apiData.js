/**
 * Normalizes API envelope data to arrays for safe .map() in UI.
 */

/**
 * @param {object} res - Axios response.data envelope { success, data, pagination }
 * @param {string[]} keys - Keys to try under data (e.g. notifications, logs, extinguishers)
 * @returns {unknown[]}
 */
export function unwrapList(res, keys = []) {
  const payload = res?.data ?? res;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  for (const key of keys) {
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return [];
}

/**
 * Parses a paginated list API envelope from api modules (already unwrapped axios .data).
 * @param {object} envelope - { success, data, pagination } from authApi/listUsers etc.
 * @param {string[]} listKeys - e.g. ['extinguishers', 'inspections', 'users']
 */
export function parseListResponse(envelope, listKeys = []) {
  const rows = unwrapList(envelope, listKeys);
  const pagination = envelope?.pagination ?? envelope?.data?.pagination ?? null;
  return { rows, pagination };
}
