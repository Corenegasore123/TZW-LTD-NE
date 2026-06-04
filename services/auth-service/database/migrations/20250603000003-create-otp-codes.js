/**
 * @file 20250603000003-create-otp-codes.js
 * Creates `otp_codes` — bcrypt-hashed 6-digit OTPs for password reset.
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize').Sequelize} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('otp_codes', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'auth_users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      otp_hash: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'bcrypt hash of OTP digits',
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      used: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('otp_codes', ['user_id'], { name: 'otp_codes_user_id_idx' });
    await queryInterface.addIndex('otp_codes', ['expires_at'], { name: 'otp_codes_expires_at_idx' });
    await queryInterface.addIndex('otp_codes', ['used'], { name: 'otp_codes_used_idx' });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.dropTable('otp_codes');
  },
};
