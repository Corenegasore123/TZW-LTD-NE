/**
 * @file MaintenanceLog.js
 * Sequelize model for maintenance work orders and customer service appointments.
 *
 * Table name: maintenance_logs (spec requirement).
 * Customer appointments (POST /maintenance/appointments) create rows with status=pending.
 * Inspector field logs (POST /maintenance) create completed or in_progress records.
 */

const { DataTypes, Model } = require('sequelize');
const { MAINTENANCE_STATUSES, MAINTENANCE_SERVICE_TYPES } = require('../constants/enums');

class MaintenanceLog extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof MaintenanceLog}
   */
  static initModel(sequelize) {
    MaintenanceLog.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },

        extinguisherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'extinguisher_id',
          comment: 'Equipment under service (HTTP-validated)',
        },

        /** Optional link when maintenance follows a failed inspection. */
        inspectionId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'inspection_id',
          comment: 'Related inspection row in this database',
        },

        technicianId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'technician_id',
          comment: 'Staff UUID from x-user-id when logged by inspector',
        },

        /** Customer UUID for portal filtering without re-querying extinguisher-service. */
        customerId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'customer_id',
          comment: 'Owning customer for appointment requests',
        },

        serviceType: {
          type: DataTypes.ENUM(...MAINTENANCE_SERVICE_TYPES),
          allowNull: true,
          field: 'service_type',
          comment: 'inspection | recharge | replacement (customer appointments)',
        },

        actionTaken: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'action_taken',
          comment: 'Description of work performed',
        },

        maintenanceDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'maintenance_date',
          comment: 'Date work was performed',
        },

        /** Preferred date for customer-submitted appointments. */
        scheduledDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'scheduled_date',
          comment: 'Customer preferred service date',
        },

        issuesIdentified: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'issues_identified',
        },

        partsReplaced: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'parts_replaced',
        },

        cost: {
          type: DataTypes.DECIMAL(12, 2),
          allowNull: true,
          comment: 'Service cost in local currency',
        },

        notes: {
          type: DataTypes.TEXT,
          allowNull: true,
          comment: 'Technician or customer notes',
        },

        status: {
          type: DataTypes.ENUM(...MAINTENANCE_STATUSES),
          allowNull: false,
          defaultValue: 'pending',
        },

        nextMaintenanceDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'next_maintenance_date',
        },
      },
      {
        sequelize,
        modelName: 'MaintenanceLog',
        tableName: 'maintenance_logs',
        underscored: true,
        indexes: [
          { fields: ['extinguisher_id'] },
          { fields: ['customer_id'] },
          { fields: ['status'] },
          { fields: ['inspection_id'] },
        ],
      }
    );

    return MaintenanceLog;
  }

  toSafeJSON() {
    const row = this.get({ plain: true });
    return {
      id: row.id,
      extinguisherId: row.extinguisherId,
      inspectionId: row.inspectionId ?? null,
      technicianId: row.technicianId ?? null,
      customerId: row.customerId ?? null,
      type: row.serviceType ?? null,
      serviceType: row.serviceType ?? null,
      actionTaken: row.actionTaken ?? null,
      maintenanceDate: row.maintenanceDate ?? null,
      scheduledDate: row.scheduledDate ?? null,
      issuesIdentified: row.issuesIdentified ?? null,
      partsReplaced: row.partsReplaced ?? null,
      cost: row.cost != null ? Number(row.cost) : null,
      notes: row.notes ?? null,
      technicianNotes: row.notes ?? null,
      description: row.actionTaken ?? row.notes ?? null,
      status: row.status,
      nextMaintenanceDate: row.nextMaintenanceDate ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}

module.exports = MaintenanceLog;
