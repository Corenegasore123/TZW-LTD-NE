const { DataTypes, Model } = require('sequelize');

class NotificationRead extends Model {
  static initModel(sequelize) {
    NotificationRead.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
        },
        notificationLogId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'notification_log_id',
        },
        readerEmail: {
          type: DataTypes.STRING(255),
          allowNull: false,
          field: 'reader_email',
        },
        readAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
          field: 'read_at',
        },
      },
      {
        sequelize,
        modelName: 'NotificationRead',
        tableName: 'notification_reads',
        underscored: true,
      },
    );

    return NotificationRead;
  }
}

module.exports = NotificationRead;
