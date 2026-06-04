/**
 * @file roles.js
 * TZW LTD roles — must match @tzw-ltd/shared and the JWT role claim.
 */

export const ADMIN = 'ADMIN';
export const INSPECTOR = 'INSPECTOR';
export const USER = 'USER';

export const ALL_ROLES = [ADMIN, INSPECTOR, USER];
export const STAFF_ROLES = [ADMIN, INSPECTOR];

/** Post-login dashboard paths keyed by role. */
export const ROLE_DASHBOARDS = {
  [ADMIN]: '/admin/dashboard',
  [INSPECTOR]: '/inspector/dashboard',
  [USER]: '/user/dashboard',
};

/** Human-readable labels for sidebar and profile chips. */
export const ROLE_LABELS = {
  [ADMIN]: 'Administrator',
  [INSPECTOR]: 'Inspector',
  [USER]: 'User',
};

/**
 * Maps legacy monolith role strings to FEMS roles (for gradual migration).
 * @param {string|undefined} role
 * @returns {string}
 */
export function normalizeRole(role) {
  const map = {
    administrator: ADMIN,
    admin: ADMIN,
    employee: INSPECTOR,
    inspector: INSPECTOR,
    customer: USER,
    user: USER,
  };
  if (!role) return USER;
  const upper = String(role).toUpperCase();
  if (ALL_ROLES.includes(upper)) return upper;
  return map[String(role).toLowerCase()] || USER;
}
