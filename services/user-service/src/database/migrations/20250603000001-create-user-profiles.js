/**
 * @file 20250603000001-create-user-profiles.js
 * Initial migration: creates `user_profiles` table in user_db.
 *
 * Run: `npm run migrate` from services/user-service (or root `npm run migrate:all`).
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * Creates user_profiles with UUID primary key and soft-delete column.
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize')} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('user_profiles', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        comment: 'Auth user UUID',
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      full_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      role: {
        type: Sequelize.ENUM('ADMIN', 'INSPECTOR', 'USER'),
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Paranoid soft-delete timestamp',
      },
    });

    await queryInterface.addIndex('user_profiles', ['email'], {
      unique: true,
      name: 'user_profiles_email_unique',
    });
    await queryInterface.addIndex('user_profiles', ['role'], {
      name: 'user_profiles_role_idx',
    });
    await queryInterface.addIndex('user_profiles', ['deleted_at'], {
      name: 'user_profiles_deleted_at_idx',
    });
  },

  /**
   * Drops the table and ENUM type (PostgreSQL).
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.dropTable('user_profiles');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_user_profiles_role";');
  },
};
