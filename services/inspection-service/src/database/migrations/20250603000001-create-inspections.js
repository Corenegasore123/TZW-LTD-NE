/**
 * @file 20250603000001-create-inspections.js
 * Creates inspections table in inspection_db.
 */

'use strict';

const { INSPECTION_STATUSES, INSPECTION_RESULTS } = require('../../constants/enums');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('inspections', {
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
      inspector_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      scheduled_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      scheduled_time: {
        type: Sequelize.TIME,
        allowNull: true,
      },
      completed_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM(...INSPECTION_STATUSES),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      result: {
        type: Sequelize.ENUM(...INSPECTION_RESULTS),
        allowNull: true,
      },
      findings: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      recommendations: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      next_inspection_date: {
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

    await queryInterface.addIndex('inspections', ['extinguisher_id']);
    await queryInterface.addIndex('inspections', ['inspector_id']);
    await queryInterface.addIndex('inspections', ['status']);
    await queryInterface.addIndex('inspections', ['scheduled_date']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('inspections');
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_inspections_status";'
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_inspections_result";'
    );
  },
};
