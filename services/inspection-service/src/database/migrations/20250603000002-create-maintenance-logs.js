/**
 * @file 20250603000002-create-maintenance-logs.js
 * Creates maintenance_logs table in inspection_db.
 */

'use strict';

const { MAINTENANCE_STATUSES, MAINTENANCE_SERVICE_TYPES } = require('../../constants/enums');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('maintenance_logs', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
      },
      extinguisher_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      inspection_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      technician_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      service_type: {
        type: Sequelize.ENUM(...MAINTENANCE_SERVICE_TYPES),
        allowNull: true,
      },
      action_taken: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      maintenance_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      scheduled_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      issues_identified: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      parts_replaced: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      cost: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM(...MAINTENANCE_STATUSES),
        allowNull: false,
        defaultValue: 'pending',
      },
      next_maintenance_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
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
    });

    await queryInterface.addIndex('maintenance_logs', ['extinguisher_id']);
    await queryInterface.addIndex('maintenance_logs', ['customer_id']);
    await queryInterface.addIndex('maintenance_logs', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('maintenance_logs');
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_maintenance_logs_status";'
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_maintenance_logs_service_type";'
    );
  },
};
