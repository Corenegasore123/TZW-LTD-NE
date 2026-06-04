/**
 * @file Inspection.js
 * Sequelize model for scheduled and completed field inspections (inspection_db.inspections).
 *
 * extinguisherId is NOT a foreign key to another database — it is a logical reference
 * resolved at runtime via HTTP calls to extinguisher-service.
 */

const { DataTypes, Model } = require('sequelize');
const { INSPECTION_STATUSES, INSPECTION_RESULTS } = require('../constants/enums');

class Inspection extends Model {
  /**
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof Inspection}
   */
  static initModel(sequelize) {
    Inspection.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
          comment: 'Primary key',
        },

        /** Logical FK to extinguisher_db — validated via extinguisher-service HTTP. */
        extinguisherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'extinguisher_id',
          comment: 'Target extinguisher UUID (extinguisher-service)',
        },

        /** Assigned inspector — copied from gateway x-user-id on create. */
        inspectorId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'inspector_id',
          comment: 'Staff user UUID performing the inspection',
        },

        scheduledDate: {
          type: DataTypes.DATEONLY,
          allowNull: false,
          field: 'scheduled_date',
          comment: 'Calendar date the inspection is planned',
        },

        scheduledTime: {
          type: DataTypes.TIME,
          allowNull: true,
          field: 'scheduled_time',
          comment: 'Optional time-of-day slot',
        },

        completedDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'completed_date',
          comment: 'Date the inspection was finished',
        },

        status: {
          type: DataTypes.ENUM(...INSPECTION_STATUSES),
          allowNull: false,
          defaultValue: 'scheduled',
          comment: 'scheduled | completed | overdue | cancelled',
        },

        result: {
          type: DataTypes.ENUM(...INSPECTION_RESULTS),
          allowNull: true,
          comment: 'Outcome after completion (pass, fail, needs_maintenance)',
        },

        findings: {
          type: DataTypes.TEXT,
          allowNull: true,
          comment: 'Inspector observations from the field visit',
        },

        recommendations: {
          type: DataTypes.TEXT,
          allowNull: true,
          comment: 'Follow-up actions suggested to the customer',
        },

        nextInspectionDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'next_inspection_date',
          comment: 'Recommended next visit date (often +6 months)',
        },
      },
      {
        sequelize,
        modelName: 'Inspection',
        tableName: 'inspections',
        underscored: true,
        indexes: [
          { fields: ['extinguisher_id'] },
          { fields: ['inspector_id'] },
          { fields: ['status'] },
          { fields: ['scheduled_date'] },
        ],
      }
    );

    return Inspection;
  }

  /** API-safe camelCase JSON. */
  toSafeJSON() {
    const row = this.get({ plain: true });
    return {
      id: row.id,
      extinguisherId: row.extinguisherId,
      inspectorId: row.inspectorId,
      scheduledDate: row.scheduledDate,
      scheduledTime: row.scheduledTime ?? null,
      completedDate: row.completedDate ?? null,
      status: row.status,
      result: row.result ?? null,
      findings: row.findings ?? null,
      recommendations: row.recommendations ?? null,
      nextInspectionDate: row.nextInspectionDate ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}

module.exports = Inspection;
