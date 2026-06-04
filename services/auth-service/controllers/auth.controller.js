/**
 * @file auth.controller.js
 * HTTP handlers for authentication routes.
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const authService = require('../services/auth.service');
const {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_SECURE,
  REFRESH_COOKIE_SAME_SITE,
} = require('../config/env');

function refreshCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: REFRESH_COOKIE_SECURE,
    sameSite: REFRESH_COOKIE_SAME_SITE,
    maxAge: maxAgeMs,
    path: '/',
  };
}

function setRefreshCookie(res, refreshToken, expiresAt) {
  const maxAgeMs = Math.max(0, expiresAt.getTime() - Date.now());
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(maxAgeMs));
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: REFRESH_COOKIE_SECURE,
    sameSite: REFRESH_COOKIE_SAME_SITE,
    path: '/',
  });
}

function getRefreshTokenFromRequest(req) {
  return req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
}

/** POST /auth/register */
async function register(req, res) {
  const result = await authService.registerUser(req.app.locals.logger, req.body);
  const message = result.emailSent
    ? 'Verification code sent to your email'
    : 'Account created — use the development code on the next screen';

  return sendSuccess(res, {
    status: 201,
    message,
    data: {
      email: result.email,
      otpRequired: true,
      emailSent: result.emailSent,
      ...(result.devOtpCode ? { devOtpCode: result.devOtpCode } : {}),
    },
  });
}

/** POST /auth/verify-account-otp */
async function verifyAccountOtp(req, res) {
  const user = await authService.verifyAccountOtp(
    req.app.locals.logger,
    req.body.email,
    req.body.code,
  );
  return sendSuccess(res, {
    message: 'Account verified successfully',
    data: user.toSafeJSON(),
  });
}

/** POST /auth/login */
async function login(req, res) {
  const result = await authService.loginUser(
    req.app.locals.logger,
    req.body.email,
    req.body.password,
  );

  const message = result.emailSent
    ? 'Verification code sent to your email'
    : 'Email could not be delivered — use the development code shown on the next screen';

  return sendSuccess(res, {
    message,
    data: {
      otpRequired: true,
      email: result.email,
      emailSent: result.emailSent,
      ...(result.devOtpCode ? { devOtpCode: result.devOtpCode } : {}),
    },
  });
}

/** POST /auth/verify-login-otp */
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

async function logout(req, res) {
  const token = getRefreshTokenFromRequest(req);
  await authService.logoutUser(token);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out', data: null });
}

/** POST /auth/forgot-password */
async function forgotPassword(req, res) {
  const delivery = await authService.forgotPassword(req.app.locals.logger, req.body.email);
  return sendSuccess(res, {
    message: 'If that email is registered, a reset code has been sent',
    data: {
      emailSent: delivery?.emailSent !== false,
      ...(delivery?.devOtpCode ? { devOtpCode: delivery.devOtpCode } : {}),
    },
  });
}

async function resetPassword(req, res) {
  const user = await authService.resetPassword(req.body);
  return sendSuccess(res, {
    message: 'Password reset successful',
    data: user.toSafeJSON(),
  });
}

async function changePassword(req, res) {
  const user = await authService.changePassword(
    req.user.id,
    req.body.currentPassword,
    req.body.newPassword,
  );
  return sendSuccess(res, {
    message: 'Password changed',
    data: user.toSafeJSON(),
  });
}

async function getMe(req, res) {
  const user = await authService.getUserById(req.user.id);
  return sendSuccess(res, {
    message: 'User retrieved',
    data: user.toSafeJSON(),
  });
}

module.exports = {
  register,
  verifyAccountOtp,
  login,
  verifyLoginOtp,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
};
