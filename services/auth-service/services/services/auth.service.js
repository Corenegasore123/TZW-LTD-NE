/**
 * @file auth.service.js
 * Core authentication business logic.
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const { AppError, roles } = require('@tzw-ltd/shared');
const { AuthUser, OtpCode } = require('../models');
const tokenService = require('./token.service');
const integrationService = require('./integration.service');
const { generateOtpCode, hashOtpCode, compareOtpCode } = require('../utils/crypto');
const { BCRYPT_ROUNDS, OTP_EXPIRY_MS, ALLOW_DEV_OTP_LOG } = require('../config/env');

async function deliverOtpEmail(logger, { sendFn, email, firstName, code, logLabel }) {
  try {
    await sendFn(logger, email, firstName, code);
    return { emailSent: true };
  } catch (err) {
    logger.error(`Failed to send ${logLabel} email`, { err: err.message });
    if (ALLOW_DEV_OTP_LOG) {
      logger.warn(`${logLabel} OTP (dev fallback — check service logs)`, { email, code });
      return { emailSent: false };
    }
    throw new AppError('Could not send your verification code, please try again', 502);
  }
}

async function issueOtp(userId, purpose) {
  await OtpCode.destroy({ where: { userId, purpose, used: false } });
  const code = generateOtpCode();
  const otpHash = await hashOtpCode(code);
  await OtpCode.create({
    userId,
    otpHash,
    purpose,
    used: false,
    expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
  });
  return code;
}

async function registerUser(logger, input) {
  const email = input.email.trim().toLowerCase();
  const existing = await AuthUser.findOne({ where: { email } });
  if (existing) throw new AppError('Email already registered', 409);

  const user = await AuthUser.create({
    id: uuidv4(),
    email,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: null,
    role: roles.USER,
    isActive: true,
    isVerified: false,
  });

  try {
    await integrationService.createUserProfile(logger, {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    });
  } catch (err) {
    await user.destroy();
    throw new AppError('Registration could not be completed', 503);
  }

  const code = await issueOtp(user.id, 'account_verify');
  const delivery = await deliverOtpEmail(logger, {
    email: user.email,
    firstName: user.firstName,
    code,
    sendFn: integrationService.sendAccountVerifyOtp,
    logLabel: 'ACCOUNT_VERIFY',
  });

  return { user, email: user.email, otpRequired: true, ...delivery };
}

async function verifyAccountOtp(logger, email, code) {
  const user = await AuthUser.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user || !user.isActive) throw new AppError('Invalid or expired verification code', 400);
  if (user.isVerified) return user;

  const otpRow = await OtpCode.findOne({
    where: { userId: user.id, purpose: 'account_verify', used: false, expiresAt: { [Op.gt]: new Date() } },
    order: [['created_at', 'DESC']],
  });
  if (!otpRow || !(await compareOtpCode(code, otpRow.otpHash))) {
    throw new AppError('Invalid or expired verification code', 400);
  }

  otpRow.used = true;
  await otpRow.save();
  user.isVerified = true;
  await user.save();

  try {
    await integrationService.sendWelcomeEmail(logger, user.email, user.firstName);
  } catch (err) {
    logger.warn('Welcome email failed', { err: err.message });
  }
  return user;
}

async function loginUser(logger, email, password) {
  const user = await AuthUser.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated', 403);
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isVerified) {
    const code = await issueOtp(user.id, 'account_verify');
    const delivery = await deliverOtpEmail(logger, {
      email: user.email,
      firstName: user.firstName,
      code,
      sendFn: integrationService.sendAccountVerifyOtp,
      logLabel: 'ACCOUNT_VERIFY',
    });
    return {
      email: user.email,
      isVerified: false,
      accountVerifyRequired: true,
      ...delivery,
    };
  }

  const code = await issueOtp(user.id, 'login');
  const delivery = await deliverOtpEmail(logger, {
    email: user.email,
    firstName: user.firstName,
    code,
    sendFn: integrationService.sendLoginOtp,
    logLabel: 'LOGIN',
  });
  return { email: user.email, otpRequired: true, ...delivery };
}

async function verifyLoginOtp(email, code) {
  const user = await AuthUser.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user || !user.isActive) throw new AppError('Invalid or expired verification code', 400);
  if (!user.isVerified) {
    throw new AppError('Please verify your email before signing in.', 403);
  }

  const otpRow = await OtpCode.findOne({
    where: { userId: user.id, purpose: 'login', used: false, expiresAt: { [Op.gt]: new Date() } },
    order: [['created_at', 'DESC']],
  });
  if (!otpRow || !(await compareOtpCode(code, otpRow.otpHash))) {
    throw new AppError('Invalid or expired verification code', 400);
  }

  otpRow.used = true;
  await otpRow.save();
  user.lastLogin = new Date();
  await user.save();
  return { user, ...(await tokenService.issueTokenPair(user)) };
}

async function refreshSession(refreshToken) {
  return tokenService.rotateRefreshToken(refreshToken);
}

async function logoutUser(refreshToken) {
  await tokenService.revokeRefreshToken(refreshToken);
}

async function forgotPassword(logger, email) {
  const user = await AuthUser.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user) return { emailSent: true };

  const code = await issueOtp(user.id, 'password_reset');
  return deliverOtpEmail(logger, {
    email: user.email,
    firstName: user.firstName,
    code,
    sendFn: integrationService.sendPasswordResetOtp,
    logLabel: 'PASSWORD_RESET',
  });
}

async function resetPassword(input) {
  const user = await AuthUser.findOne({ where: { email: input.email.trim().toLowerCase() } });
  if (!user) throw new AppError('Invalid or expired reset code', 400);

  const otpRow = await OtpCode.findOne({
    where: { userId: user.id, purpose: 'password_reset', used: false, expiresAt: { [Op.gt]: new Date() } },
    order: [['created_at', 'DESC']],
  });
  if (!otpRow || !(await compareOtpCode(input.code, otpRow.otpHash))) {
    throw new AppError('Invalid or expired reset code', 400);
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await user.save();
  otpRow.used = true;
  await otpRow.save();
  await tokenService.revokeAllRefreshTokens(user.id);
  return user;
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await AuthUser.findByPk(userId);
  if (!user || !user.isActive) throw new AppError('User not found', 404);
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError('Current password is incorrect', 400);
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
  await tokenService.revokeAllRefreshTokens(user.id);
  return user;
}

async function getUserById(userId) {
  const user = await AuthUser.findByPk(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

module.exports = {
  registerUser,
  verifyAccountOtp,
  loginUser,
  verifyLoginOtp,
  refreshSession,
  logoutUser,
  forgotPassword,
  resetPassword,
  changePassword,
  getUserById,
};
