/**
 * @file NotificationLog.js
 * Sequelize model for `notification_logs` — audit record per email send attempt.
 */

const { DataTypes, Model } = require('sequelize');

/** @typedef {'pending'|'sent'|'failed'|'skipped'} NotificationStatus */

/**
 * @typedef {object} NotificationLogAttributes
 * @property {string} id
 * @property {string} recipientEmail
 * @property {string} templateName
 * @property {string} subject
 * @property {NotificationStatus} status
 * @property {string|null} errorMessage
 * @property {object|null} templateData
 * @property {string|null} messageId
 * @property {string} triggeredBy
 * @property {string|null} scheduledReminderId
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * Immutable-style audit row (updates only status/error fields on retry flows).
 * @extends {Model<NotificationLogAttributes>}
 */
class NotificationLog extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof NotificationLog}
   */
  static initModel(sequelize) {
    NotificationLog.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
        },
        recipientEmail: {
          type: DataTypes.STRING(255),
          allowNull: false,
          field: 'recipient_email',
          validate: { isEmail: true },
        },
        templateName: {
          type: DataTypes.STRING(80),
          allowNull: false,
          field: 'template_name',
        },
        subject: {
          type: DataTypes.STRING(255),
          allowNull: false,
        },
        status: {
          type: DataTypes.ENUM('pending', 'sent', 'failed', 'skipped'),
          allowNull: false,
          defaultValue: 'pending',
        },
        errorMessage: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'error_message',
        },
        templateData: {
          type: DataTypes.JSONB,
          allowNull: true,
          field: 'template_data',
        },
        messageId: {
          type: DataTypes.STRING(255),
          allowNull: true,
          field: 'message_id',
        },
        triggeredBy: {
          type: DataTypes.STRING(80),
          allowNull: false,
          defaultValue: 'api',
          field: 'triggered_by',
        },
        scheduledReminderId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'scheduled_reminder_id',
        },
      },
      {
        sequelize,
        modelName: 'NotificationLog',
        tableName: 'notification_logs',
        underscored: true,
      }
    );

    return NotificationLog;
  }
}

module.exports = NotificationLog;
