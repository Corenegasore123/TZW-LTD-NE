/**
 * @file RefreshToken.js
 * Sequelize model for refresh token sessions (`refresh_tokens` table).
 *
 * Only a SHA-256 hash of the refresh JWT is stored — never the raw token.
 * Rotation on POST /auth/refresh-token deletes the old row and inserts a new hash.
 */

const { DataTypes, Model } = require('sequelize');

/**
 * @typedef {object} RefreshTokenAttributes
 * @property {string} id - UUID primary key for this session row
 * @property {string} userId - FK to auth_users.id
 * @property {string} tokenHash - SHA-256 hex of refresh JWT
 * @property {Date} expiresAt - Wall-clock expiry (matches JWT exp)
 * @property {Date} createdAt
 */

/**
 * Persisted refresh session metadata.
 * @extends {Model<RefreshTokenAttributes>}
 */
class RefreshToken extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof RefreshToken}
   */
  static initModel(sequelize) {
    RefreshToken.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          comment: 'Refresh session row id',
        },

        /** Owner of this refresh session. */
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'user_id',
          references: { model: 'auth_users', key: 'id' },
          onDelete: 'CASCADE',
          comment: 'Auth user UUID',
        },

        /**
         * SHA-256 hash of the refresh JWT string — compared on refresh/logout.
         */
        tokenHash: {
          type: DataTypes.STRING(64),
          allowNull: false,
          field: 'token_hash',
          comment: 'Hashed refresh token value',
        },

        /** Hard expiry — row ignored after this instant. */
        expiresAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'expires_at',
          comment: 'Refresh token expiration timestamp',
        },
      },
      {
        sequelize,
        modelName: 'RefreshToken',
        tableName: 'refresh_tokens',
        underscored: true,
        updatedAt: false,
        indexes: [
          { fields: ['user_id'] },
          { fields: ['token_hash'] },
          { fields: ['expires_at'] },
        ],
      }
    );

    return RefreshToken;
  }
}

module.exports = RefreshToken;
