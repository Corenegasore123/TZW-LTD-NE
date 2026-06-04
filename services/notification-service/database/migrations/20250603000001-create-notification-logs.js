/**
 * @file 20250603000001-create-notification-logs.js
 * Creates `notification_logs` — immutable audit trail of every email attempt.
 *
 * Stores template name, rendered subject, delivery status, and optional nodemailer
 * message id for support investigations. Does not store full HTML bodies long-term
 * (templateData JSON holds the variables used at send time).
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize').Sequelize} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notification_logs', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        comment: 'Primary key for this send attempt',
      },
      recipient_email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Destination inbox',
      },
      template_name: {
        type: Sequelize.STRING(80),
        allowNull: false,
        comment: 'Template key from constants/templates.js',
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Email subject line actually sent (or attempted)',
      },
      status: {
        type: Sequelize.ENUM('pending', 'sent', 'failed', 'skipped'),
        allowNull: false,
        defaultValue: 'pending',
        comment: 'Delivery outcome',
      },
      error_message: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'SMTP or validation error when status=failed',
      },
      template_data: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Interpolation variables passed to template renderer',
      },
      message_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'nodemailer Message-ID when SMTP succeeds',
      },
      triggered_by: {
        type: Sequelize.STRING(80),
        allowNull: false,
        defaultValue: 'api',
        comment: 'Source: api | cron_daily | scheduled_reminder | internal',
      },
      scheduled_reminder_id: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'FK to scheduled_reminders when send originated from scheduler',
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

    await queryInterface.addIndex('notification_logs', ['recipient_email'], {
      name: 'notification_logs_recipient_email_idx',
    });
    await queryInterface.addIndex('notification_logs', ['template_name'], {
      name: 'notification_logs_template_name_idx',
    });
    await queryInterface.addIndex('notification_logs', ['status'], {
      name: 'notification_logs_status_idx',
    });
    await queryInterface.addIndex('notification_logs', ['created_at'], {
      name: 'notification_logs_created_at_idx',
    });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.dropTable('notification_logs');
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_notification_logs_status";'
    );
  },
};
