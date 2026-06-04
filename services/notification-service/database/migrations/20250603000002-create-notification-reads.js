'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notification_reads', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      notification_log_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'notification_logs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      reader_email: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      read_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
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

    await queryInterface.addIndex('notification_reads', ['notification_log_id', 'reader_email'], {
      unique: true,
      name: 'notification_reads_log_reader_unique',
    });
    await queryInterface.addIndex('notification_reads', ['reader_email'], {
      name: 'notification_reads_reader_email_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notification_reads');
  },
};
