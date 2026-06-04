/**
 * @file 20250603000004-add-purpose-to-otp-codes.js
 * Adds a `purpose` column so we can tell login (2FA) OTPs apart from
 * password-reset OTPs and never accept one in place of the other.
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize').Sequelize} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('otp_codes', 'purpose', {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: 'password_reset',
      comment: "Why the OTP was issued: 'login' or 'password_reset'",
    });

    await queryInterface.addIndex('otp_codes', ['purpose'], {
      name: 'otp_codes_purpose_idx',
    });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.removeIndex('otp_codes', 'otp_codes_purpose_idx');
    await queryInterface.removeColumn('otp_codes', 'purpose');
  },
};
