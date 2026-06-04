/**
 * @file 20250603000001-create-extinguishers.js
 * Initial migration: creates `extinguishers` table in extinguisher_db.
 */

'use strict';

const {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_SIZES,
  EXTINGUISHER_STATUSES,
} = require('../../constants/extinguisherEnums');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize')} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('extinguishers', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      serial_number: {
        type: Sequelize.STRING(80),
        allowNull: false,
        unique: true,
      },
      product_code: {
        type: Sequelize.STRING(40),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(200),
        allowNull: false,
        defaultValue: 'Main warehouse',
      },
      building: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      floor: {
        type: Sequelize.STRING(40),
        allowNull: true,
      },
      type: {
        type: Sequelize.ENUM(...EXTINGUISHER_TYPES),
        allowNull: false,
      },
      size: {
        type: Sequelize.ENUM(...EXTINGUISHER_SIZES),
        allowNull: true,
      },
      capacity: {
        type: Sequelize.STRING(40),
        allowNull: true,
      },
      manufacturer_name: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      installation_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      last_inspection_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      next_inspection_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      expiry_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM(...EXTINGUISHER_STATUSES),
        allowNull: false,
        defaultValue: 'pending_inspection',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      stock_qty: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      price: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true,
      },
      is_inventory: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      created_by: {
        type: Sequelize.UUID,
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
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex('extinguishers', ['serial_number'], {
      unique: true,
      name: 'extinguishers_serial_number_unique',
    });
    await queryInterface.addIndex('extinguishers', ['status'], { name: 'extinguishers_status_idx' });
    await queryInterface.addIndex('extinguishers', ['expiry_date'], { name: 'extinguishers_expiry_date_idx' });
    await queryInterface.addIndex('extinguishers', ['is_inventory'], { name: 'extinguishers_is_inventory_idx' });
    await queryInterface.addIndex('extinguishers', ['customer_id'], { name: 'extinguishers_customer_id_idx' });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.dropTable('extinguishers');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_extinguishers_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_extinguishers_size";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_extinguishers_status";');
  },
};
