/**
 * @file OtpCode.js
 * Sequelize model for one-time codes (`otp_codes` table).
 *
 * Used for password reset and login two-factor (6-digit numeric OTP). Codes are
 * stored hashed with bcrypt so a database leak does not reveal usable OTPs.
 */

/** Allowed reasons an OTP is issued. */
const OTP_PURPOSES = Object.freeze(['login', 'password_reset', 'account_verify']);

const { DataTypes, Model } = require('sequelize');

/**
 * @typedef {object} OtpCodeAttributes
 * @property {string} id - UUID primary key
 * @property {string} userId - FK to auth_users.id
 * @property {string} otpHash - bcrypt hash of 6-digit OTP
 * @property {Date} expiresAt - OTP invalid after this instant (10 minutes)
 * @property {boolean} used - True after successful reset (prevents replay)
 * @property {Date} createdAt
 */

/**
 * Hashed OTP record for password recovery.
 * @extends {Model<OtpCodeAttributes>}
 */
class OtpCode extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof OtpCode}
   */
  static initModel(sequelize) {
    OtpCode.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          comment: 'OTP row identifier',
        },

        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'user_id',
          references: { model: 'auth_users', key: 'id' },
          onDelete: 'CASCADE',
          comment: 'User receiving the OTP',
        },

        /**
         * bcrypt hash of the 6-digit code (never store plaintext OTP).
         */
        otpHash: {
          type: DataTypes.STRING(255),
          allowNull: false,
          field: 'otp_hash',
          comment: 'bcrypt hash of numeric OTP',
        },

        expiresAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'expires_at',
          comment: 'OTP expiry (typically now + 10 minutes)',
        },

        /**
         * Flipped to true when the OTP is consumed (reset or login verify).
         */
        used: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          comment: 'Whether OTP has been redeemed',
        },

        /**
         * Distinguishes login 2FA codes from password-reset codes so a code
         * issued for one flow can never be redeemed in the other.
         */
        purpose: {
          type: DataTypes.STRING(32),
          allowNull: false,
          defaultValue: 'password_reset',
          validate: { isIn: [OTP_PURPOSES] },
          comment: "Reason the OTP was issued: 'login' or 'password_reset'",
        },
      },
      {
        sequelize,
        modelName: 'OtpCode',
        tableName: 'otp_codes',
        underscored: true,
        updatedAt: false,
        indexes: [
          { fields: ['user_id'] },
          { fields: ['expires_at'] },
          { fields: ['used'] },
          { fields: ['purpose'] },
        ],
      }
    );

    return OtpCode;
  }
}

module.exports = OtpCode;
module.exports.OTP_PURPOSES = OTP_PURPOSES;
