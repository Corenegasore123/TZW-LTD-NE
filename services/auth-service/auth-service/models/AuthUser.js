/**
 * @file AuthUser.js
 * Sequelize model for credential records in auth_db (`auth_users` table).
 *
 * This service owns passwords and JWT lifecycle only. Display profiles live in
 * user-service and share the same UUID primary key.
 */

const { DataTypes, Model } = require('sequelize');
const { ALL_ROLES } = require('@tzw-ltd/shared').roles;

/**
 * @typedef {object} AuthUserAttributes
 * @property {string} id - UUID primary key (also user_profiles.id)
 * @property {string} email - Unique login identifier
 * @property {string} passwordHash - bcrypt hash (never returned to clients)
 * @property {string} role - ADMIN | INSPECTOR | USER
 * @property {string} firstName - Given name
 * @property {string} lastName - Family name
 * @property {string|null} phone - Optional contact number
 * @property {boolean} isActive - False disables login without deleting row
 * @property {boolean} isVerified - Email verified flag (OTP flow / admin bypass)
 * @property {Date|null} lastLogin - Updated on successful login
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * Platform user credentials entity.
 * @extends {Model<AuthUserAttributes>}
 */
class AuthUser extends Model {
  /**
   * Registers the model on the shared Sequelize instance.
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof AuthUser}
   */
  static initModel(sequelize) {
    AuthUser.init(
      {
        /**
         * UUID v4 — generated on register; seeder uses fixed admin UUID.
         */
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          comment: 'Shared user id across microservices',
        },

        /** Unique email for login and password reset lookup. */
        email: {
          type: DataTypes.STRING(255),
          allowNull: false,
          unique: true,
          validate: { isEmail: true },
          comment: 'Login email address',
        },

        /**
         * bcrypt hash (12 rounds). Column never exposed in API responses.
         */
        passwordHash: {
          type: DataTypes.STRING(255),
          allowNull: false,
          field: 'password_hash',
          comment: 'bcrypt password digest',
        },

        /**
         * Authorization role stored in JWT and forwarded as x-user-role.
         */
        role: {
          type: DataTypes.ENUM(...ALL_ROLES),
          allowNull: false,
          comment: 'FEMS role: ADMIN, INSPECTOR, or USER',
        },

        firstName: {
          type: DataTypes.STRING(100),
          allowNull: false,
          field: 'first_name',
          comment: 'User given name',
        },

        lastName: {
          type: DataTypes.STRING(100),
          allowNull: false,
          field: 'last_name',
          comment: 'User family name',
        },

        phone: {
          type: DataTypes.STRING(30),
          allowNull: true,
          defaultValue: null,
          comment: 'Optional phone captured at registration',
        },

        /**
         * Soft account disable — admin can set false without deleting credentials.
         */
        isActive: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          field: 'is_active',
          comment: 'Whether login is permitted',
        },

        /**
         * Email verification state — login may be blocked until true (frontend guard).
         */
        isVerified: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          field: 'is_verified',
          comment: 'Email verification completed',
        },

        /**
         * Timestamp of most recent successful authentication.
         */
        lastLogin: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'last_login',
          comment: 'Last successful login instant',
        },
      },
      {
        sequelize,
        modelName: 'AuthUser',
        tableName: 'auth_users',
        underscored: true,
        indexes: [
          { unique: true, fields: ['email'] },
          { fields: ['role'] },
          { fields: ['is_active'] },
        ],
      }
    );

    return AuthUser;
  }

  /**
   * Client-safe JSON — strips passwordHash.
   * @returns {object}
   */
  toSafeJSON() {
    const row = this.get({ plain: true });
    return {
      id: row.id,
      email: row.email,
      firstName: row.firstName,
      lastName: row.lastName,
      phone: row.phone ?? null,
      role: row.role,
      isActive: row.isActive,
      isVerified: row.isVerified,
      lastLogin: row.lastLogin ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}

module.exports = AuthUser;
