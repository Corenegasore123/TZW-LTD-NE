/**
 * @file 20250603000002-create-scheduled-reminders.js
 * Creates `scheduled_reminders` — deferred email jobs from POST /notifications/schedule-reminder.
 *
 * A lightweight processor runs every minute to dispatch rows whose send_at <= now().
 * The daily 08:00 cron separately pulls bulk due items from extinguisher/inspection services.
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize').Sequelize} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('scheduled_reminders', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      },
      recipient_email: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      template_name: {
        type: Sequelize.STRING(80),
        allowNull: false,
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Optional override; otherwise DEFAULT_SUBJECTS applies at send time',
      },
      template_data: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      reminder_type: {
        type: Sequelize.STRING(40),
        allowNull: true,
        comment: '30_day | 14_day | 7_day | final_warning | inspection_* etc.',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'Customer auth UUID when known',
      },
      extinguisher_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      inspection_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      send_at: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'UTC timestamp when this reminder becomes eligible',
      },
      status: {
        type: Sequelize.ENUM('pending', 'sent', 'cancelled', 'failed'),
        allowNull: false,
        defaultValue: 'pending',
      },
      last_error: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex('scheduled_reminders', ['send_at', 'status'], {
      name: 'scheduled_reminders_send_at_status_idx',
    });
    await queryInterface.addIndex('scheduled_reminders', ['recipient_email'], {
      name: 'scheduled_reminders_recipient_email_idx',
    });

    /** Link notification_logs.scheduled_reminder_id after both tables exist */
    await queryInterface.addConstraint('notification_logs', {
      fields: ['scheduled_reminder_id'],
      type: 'foreign key',
      name: 'notification_logs_scheduled_reminder_id_fkey',
      references: {
        table: 'scheduled_reminders',
        field: 'id',
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.removeConstraint(
      'notification_logs',
      'notification_logs_scheduled_reminder_id_fkey'
    );
    await queryInterface.dropTable('scheduled_reminders');
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_scheduled_reminders_status";'
    );
  },
};
