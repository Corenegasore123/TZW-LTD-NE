/**
 * @file normalizeUser.js
 * Merges auth (/auth/me) and profile (/users/me) payloads into one UI user object.
 */

import { normalizeRole } from '../constants/roles';

/**
 * @param {object|null} authUser - from auth-service
 * @param {object|null} profile - from user-service
 * @returns {object|null}
 */
export function mergeAuthAndProfile(authUser, profile) {
  if (!authUser && !profile) return null;
  const firstName = authUser?.firstName || profile?.firstName || '';
  const lastName = authUser?.lastName || profile?.lastName || '';
  const fullName =
    profile?.fullName ||
    authUser?.fullName ||
    [firstName, lastName].filter(Boolean).join(' ').trim() ||
    authUser?.email ||
    'User';

  const role = normalizeRole(authUser?.role || profile?.role);

  return {
    id: authUser?.id || profile?.id,
    email: authUser?.email || profile?.email,
    firstName,
    lastName,
    fullName,
    phone: profile?.phone ?? authUser?.phone ?? null,
    department: profile?.department ?? null,
    avatarUrl: profile?.avatarUrl ?? null,
    role,
    isActive: authUser?.isActive ?? profile?.isActive ?? true,
    isVerified: authUser?.isVerified ?? true,
    lastLogin: authUser?.lastLogin ?? null,
    createdAt: authUser?.createdAt || profile?.createdAt,
    updatedAt: authUser?.updatedAt || profile?.updatedAt,
  };
}
