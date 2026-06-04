/**
 * @file token.service.js
 * JWT issuance, refresh rotation, and refresh-token persistence.
 */

const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('@tzw-ltd/shared');
const { AuthUser, RefreshToken } = require('../models');
const { hashRefreshToken } = require('../utils/crypto');
const {
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRY,
  JWT_REFRESH_EXPIRY,
} = require('../config/env');

/**
 * Builds JWT access + refresh pair and stores hashed refresh in auth_db.
 *
 * @param {import('../models/AuthUser')} user
 * @returns {Promise<{ accessToken: string, refreshToken: string, refreshExpiresAt: Date }>}
 */
async function issueTokenPair(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
  };

  const accessToken = jwt.sign(payload, JWT_ACCESS_SECRET, {
    expiresIn: JWT_ACCESS_EXPIRY,
  });

  const refreshToken = jwt.sign({ sub: user.id, jti: uuidv4() }, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRY,
  });

  const decoded = jwt.decode(refreshToken);
  const refreshExpiresAt = new Date(decoded.exp * 1000);

  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiresAt,
  });

  return { accessToken, refreshToken, refreshExpiresAt };
}

/**
 * Verifies refresh JWT, ensures DB row exists, rotates tokens.
 *
 * @param {string} refreshToken
 * @returns {Promise<{ user: import('../models/AuthUser'), accessToken: string, refreshToken: string }>}
 */
async function rotateRefreshToken(refreshToken) {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const tokenHash = hashRefreshToken(refreshToken);
  const session = await RefreshToken.findOne({
    where: { userId: decoded.sub, tokenHash },
  });

  if (!session || session.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  await session.destroy();

  const user = await AuthUser.findByPk(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError('Account is disabled', 403);
  }

  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

/**
 * Revokes a refresh session by token string.
 * @param {string} refreshToken
 * @returns {Promise<void>}
 */
async function revokeRefreshToken(refreshToken) {
  if (!refreshToken) return;

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    const tokenHash = hashRefreshToken(refreshToken);
    await RefreshToken.destroy({ where: { userId: decoded.sub, tokenHash } });
  } catch {
    /* Token invalid/expired — treat logout as idempotent success */
  }
}

/**
 * Invalidates every refresh session for a user (e.g. after password reset).
 * @param {string} userId
 * @returns {Promise<void>}
 */
async function revokeAllRefreshTokens(userId) {
  await RefreshToken.destroy({ where: { userId } });
}

module.exports = {
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
};
