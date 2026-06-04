/**
 * @file auth.controller.js
 * HTTP handlers for authentication routes — thin layer over auth.service.js.
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const authService = require('../services/auth.service');
const {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_SECURE,
  REFRESH_COOKIE_SAME_SITE,
} = require('../config/env');

/**
 * Cookie options for httpOnly refresh token storage.
 * @param {number} maxAgeMs
 */
function refreshCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: REFRESH_COOKIE_SECURE,
    sameSite: REFRESH_COOKIE_SAME_SITE,
    maxAge: maxAgeMs,
    path: '/',
  };
}

/**
 * Sets refresh token httpOnly cookie on login/refresh responses.
 * @param {import('express').Response} res
 * @param {string} refreshToken
 * @param {Date} expiresAt
 */
function setRefreshCookie(res, refreshToken, expiresAt) {
  const maxAgeMs = Math.max(0, expiresAt.getTime() - Date.now());
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(maxAgeMs));
}

/**
 * Clears refresh cookie on logout.
 * @param {import('express').Response} res
 */
function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: REFRESH_COOKIE_SECURE,
    sameSite: REFRESH_COOKIE_SAME_SITE,
    path: '/',
  });
}

/**
 * Resolves refresh token from JSON body or httpOnly cookie.
 * @param {import('express').Request} req
 * @returns {string|undefined}
 */
function getRefreshTokenFromRequest(req) {
  return req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
}

/** POST /auth/register */
async function register(req, res) {
  const user = await authService.registerUser(req.app.locals.logger, req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Registration successful',
    data: user.toSafeJSON(),
  });
}

/** POST /auth/login — step 1: verify password, email an OTP (no tokens yet) */
async function login(req, res) {
  const result = await authService.loginUser(
    req.app.locals.logger,
    req.body.email,
    req.body.password
  );

  const message = result.emailSent
    ? 'Verification code sent to your email'
    : 'Could not send verification email — try again or contact support';

  return sendSuccess(res, {
    message,
    data: {
      otpRequired: true,
      email: result.email,
      emailSent: result.emailSent,
    },
  });
}

/** POST /auth/verify-login-otp — step 2: verify OTP, issue tokens + cookie */
async function verifyLoginOtp(req, res) {
  const result = await authService.verifyLoginOtp(req.body.email, req.body.code);
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  return sendSuccess(res, {
    message: 'Login successful',
    data: {
      user: result.user.toSafeJSON(),
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
}

/** POST /auth/refresh-token */
async function refreshToken(req, res) {
  const token = getRefreshTokenFromRequest(req);
  if (!token) {
    const { AppError } = require('@tzw-ltd/shared');
    throw new AppError('Refresh token required', 401);
  }

  const result = await authService.refreshSession(token);
  const expiresAt = result.refreshExpiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  setRefreshCookie(res, result.refreshToken, expiresAt);

  return sendSuccess(res, {
    message: 'Token refreshed',
    data: {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
}

/** POST /auth/logout */
async function logout(req, res) {
  const token = getRefreshTokenFromRequest(req);
  await authService.logoutUser(token);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out', data: null });
}

/** POST /auth/forgot-password — always 200 */
async function forgotPassword(req, res) {
  await authService.forgotPassword(req.app.locals.logger, req.body.email);
  return sendSuccess(res, {
    message: 'If that email is registered, a reset code has been sent',
    data: null,
  });
}

/** POST /auth/reset-password */
async function resetPassword(req, res) {
  const user = await authService.resetPassword(req.body);
  return sendSuccess(res, {
    message: 'Password reset successful',
    data: user.toSafeJSON(),
  });
}

/** POST /auth/change-password */
async function changePassword(req, res) {
  const user = await authService.changePassword(
    req.user.id,
    req.body.currentPassword,
    req.body.newPassword
  );
  return sendSuccess(res, {
    message: 'Password changed',
    data: user.toSafeJSON(),
  });
}

/** GET /auth/me */
async function getMe(req, res) {
  const user = await authService.getUserById(req.user.id);
  return sendSuccess(res, {
    message: 'User retrieved',
    data: user.toSafeJSON(),
  });
}

module.exports = {
  register,
  login,
  verifyLoginOtp,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
};
