/**
 * @file ScheduledReminder.js
 * Sequelize model for `scheduled_reminders` — deferred email dispatch queue.
 */

const { DataTypes, Model } = require('sequelize');

/**
 * @typedef {object} ScheduledReminderAttributes
 * @property {string} id
 * @property {string} recipientEmail
 * @property {string} templateName
 * @property {string|null} subject
 * @property {object|null} templateData
 * @property {string|null} reminderType
 * @property {string|null} userId
 * @property {string|null} extinguisherId
 * @property {string|null} inspectionId
 * @property {Date} sendAt
 * @property {'pending'|'sent'|'cancelled'|'failed'} status
 * @property {string|null} lastError
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * Queue row created via POST /notifications/schedule-reminder.
 * @extends {Model<ScheduledReminderAttributes>}
 */
class ScheduledReminder extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof ScheduledReminder}
   */
  static initModel(sequelize) {
    ScheduledReminder.init(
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
          allowNull: true,
        },
        templateData: {
          type: DataTypes.JSONB,
          allowNull: true,
          field: 'template_data',
        },
        reminderType: {
          type: DataTypes.STRING(40),
          allowNull: true,
          field: 'reminder_type',
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'user_id',
        },
        extinguisherId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'extinguisher_id',
        },
        inspectionId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'inspection_id',
        },
        sendAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'send_at',
        },
        status: {
          type: DataTypes.ENUM('pending', 'sent', 'cancelled', 'failed'),
          allowNull: false,
          defaultValue: 'pending',
        },
        lastError: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'last_error',
        },
      },
      {
        sequelize,
        modelName: 'ScheduledReminder',
        tableName: 'scheduled_reminders',
        underscored: true,
      }
    );

    return ScheduledReminder;
  }
}

module.exports = ScheduledReminder;
