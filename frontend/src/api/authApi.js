/**
 * @file authApi.js
 * Authentication endpoints proxied to auth-service via API Gateway /api/auth/*
 */

import api, { setAccessToken, clearAccessToken } from './client';

/** POST /api/auth/login — step 1: verifies password, emails an OTP (no token yet) */
export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

/** POST /api/auth/verify-login-otp — step 2: returns user + accessToken; refresh in httpOnly cookie */
export async function verifyLoginOtp({ email, code }) {
  const { data } = await api.post('/auth/verify-login-otp', { email, code });
  if (data.data?.accessToken) setAccessToken(data.data.accessToken);
  return data;
}

/** POST /api/auth/register — creates account and emails verification OTP */
export async function register(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

/** POST /api/auth/verify-account-otp — confirms email after registration */
export async function verifyAccountOtp({ email, code }) {
  const { data } = await api.post('/auth/verify-account-otp', { email, code });
  return data;
}

/** POST /api/auth/admin/staff — admin creates INSPECTOR or ADMIN (requires admin JWT) */
export async function createStaff(payload) {
  const { data } = await api.post('/auth/admin/staff', payload);
  return data;
}

/** GET /api/auth/me — current auth record */
export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data;
}

/** POST /api/auth/logout */
export async function logout() {
  try {
    await api.post('/auth/logout', {});
  } finally {
    clearAccessToken();
  }
}

/** POST /api/auth/forgot-password */
export async function forgotPassword(email) {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
}

/** POST /api/auth/reset-password */
export async function resetPassword({ email, code, newPassword }) {
  const { data } = await api.post('/auth/reset-password', { email, code, newPassword });
  return data;
}

/** POST /api/auth/change-password */
export async function changePassword({ currentPassword, newPassword }) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword });
  return data;
}

/** POST /api/auth/refresh-token — cookie-based silent session restore */
export async function refreshToken() {
  const { data } = await api.post('/auth/refresh-token', {});
  if (data.data?.accessToken) setAccessToken(data.data.accessToken);
  return data;
}

/** GET /api/auth/settings — admin system settings */
export async function getSettings() {
  const { data } = await api.get('/auth/settings');
  return data;
}

/** PUT /api/auth/settings/:key */
export async function updateSetting(key, value) {
  const { data } = await api.put(`/auth/settings/${encodeURIComponent(key)}`, { value });
  return data;
}

/** GET /api/auth/audit-logs */
export async function getAuditLogs(params) {
  const { data } = await api.get('/auth/audit-logs', { params });
  return data;
}
