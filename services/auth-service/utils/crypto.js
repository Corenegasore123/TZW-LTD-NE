/**
 * @file crypto.js
 * Hashing helpers for refresh tokens and OTP codes.
 *
 * Refresh tokens use SHA-256 (fast lookup). OTPs use bcrypt (short-lived secrets).
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { BCRYPT_ROUNDS } = require('../config/env');

/**
 * SHA-256 hex digest of a refresh JWT for storage in refresh_tokens.token_hash.
 * @param {string} token - Raw refresh JWT string
 * @returns {string}
 */
function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a cryptographically random 6-digit OTP string.
 * @returns {string}
 */
function generateOtpCode() {
  const num = crypto.randomInt(0, 1_000_000);
  return String(num).padStart(6, '0');
}

/**
 * bcrypt-hash an OTP for storage in otp_codes.otp_hash.
 * @param {string} code - Six-digit OTP
 * @returns {Promise<string>}
 */
async function hashOtpCode(code) {
  return bcrypt.hash(code, BCRYPT_ROUNDS);
}

/**
 * Compare plaintext OTP against stored bcrypt hash.
 * @param {string} code
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function compareOtpCode(code, hash) {
  return bcrypt.compare(code, hash);
}

module.exports = {
  hashRefreshToken,
  generateOtpCode,
  hashOtpCode,
  compareOtpCode,
};
