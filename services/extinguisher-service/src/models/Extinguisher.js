/**
 * @file Extinguisher.js
 * Sequelize model for fire extinguisher units and warehouse catalog SKUs in extinguisher_db.
 *
 * Each row represents either:
 * - Warehouse inventory (`is_inventory = true`) with stock quantity and price, or
 * - A deployed unit assigned to a customer (`customer_id` set) at a building location.
 *
 * Field names in the database use snake_case; API responses use camelCase via toSafeJSON().
 */

const { DataTypes, Model } = require('sequelize');
const {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_SIZES,
  EXTINGUISHER_STATUSES,
} = require('../constants/extinguisherEnums');

/**
 * @typedef {object} ExtinguisherAttributes
 * @property {string} id - UUID primary key
 * @property {string} serialNumber - Unique manufacturer serial
 * @property {string|null} productCode - Warehouse SKU / catalog code
 * @property {string} location - Room or storage area (maps to frontend storageLocation)
 * @property {string|null} building - Building name
 * @property {string|null} floor - Floor identifier
 * @property {string} type - Agent type enum
 * @property {string|null} size - Weight class enum (2.5lbs, 5lbs, 9lbs, 12lbs)
 * @property {string|null} capacity - Human-readable capacity (e.g. "6 kg")
 * @property {string|null} manufacturerName - Manufacturer label
 * @property {Date|null} installationDate - When the unit was installed
 * @property {Date|null} lastInspectionDate - Last completed inspection
 * @property {Date|null} nextInspectionDate - Auto: lastInspection + 6 months
 * @property {Date} expiryDate - End of service life
 * @property {string} status - Lifecycle enum (active, expired, in_stock, …)
 * @property {string|null} notes - Free-text notes
 * @property {number} stockQty - Warehouse units on hand (inventory only)
 * @property {number|null} price - Unit price in RWF (inventory only)
 * @property {boolean} isInventory - True for catalog/warehouse rows
 * @property {string|null} customerId - Owning customer UUID when deployed
 * @property {string|null} createdBy - Staff user UUID from x-user-id
 */

/**
 * Fire extinguisher entity.
 * @extends {Model<ExtinguisherAttributes>}
 */
class Extinguisher extends Model {
  /**
   * Registers the model on the shared Sequelize instance.
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof Extinguisher}
   */
  static initModel(sequelize) {
    Extinguisher.init(
      {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          comment: 'Primary key',
        },

        serialNumber: {
          type: DataTypes.STRING(80),
          allowNull: false,
          unique: true,
          field: 'serial_number',
          comment: 'Unique serial number on the physical unit or batch',
        },

        productCode: {
          type: DataTypes.STRING(40),
          allowNull: true,
          field: 'product_code',
          comment: 'Warehouse product / catalog code (SKU)',
        },

        location: {
          type: DataTypes.STRING(200),
          allowNull: false,
          defaultValue: 'Main warehouse',
          comment: 'Room, area, or storage location name',
        },

        building: {
          type: DataTypes.STRING(120),
          allowNull: true,
          comment: 'Building where the unit is installed',
        },

        floor: {
          type: DataTypes.STRING(40),
          allowNull: true,
          comment: 'Floor number or name',
        },

        type: {
          type: DataTypes.ENUM(...EXTINGUISHER_TYPES),
          allowNull: false,
          comment: 'Extinguishing agent type',
        },

        size: {
          type: DataTypes.ENUM(...EXTINGUISHER_SIZES),
          allowNull: true,
          comment: 'Weight class per FEMS specification',
        },

        capacity: {
          type: DataTypes.STRING(40),
          allowNull: true,
          comment: 'Display capacity string (e.g. 6 kg)',
        },

        manufacturerName: {
          type: DataTypes.STRING(120),
          allowNull: true,
          field: 'manufacturer_name',
          comment: 'Manufacturer name',
        },

        installationDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'installation_date',
          comment: 'Installation date',
        },

        lastInspectionDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'last_inspection_date',
          comment: 'Date of last completed inspection',
        },

        nextInspectionDate: {
          type: DataTypes.DATEONLY,
          allowNull: true,
          field: 'next_inspection_date',
          comment: 'Auto-calculated next inspection due date',
        },

        expiryDate: {
          type: DataTypes.DATEONLY,
          allowNull: false,
          field: 'expiry_date',
          comment: 'Service life expiry — drives expired / expiring_soon status',
        },

        status: {
          type: DataTypes.ENUM(...EXTINGUISHER_STATUSES),
          allowNull: false,
          defaultValue: 'pending_inspection',
          comment: 'Computed lifecycle status (also updated by daily cron)',
        },

        notes: {
          type: DataTypes.TEXT,
          allowNull: true,
          comment: 'Optional operator notes',
        },

        stockQty: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
          field: 'stock_qty',
          comment: 'Warehouse quantity (inventory rows only)',
        },

        price: {
          type: DataTypes.DECIMAL(12, 2),
          allowNull: true,
          comment: 'Catalog unit price in RWF',
        },

        isInventory: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          field: 'is_inventory',
          comment: 'True when row is warehouse catalog stock',
        },

        customerId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'customer_id',
          comment: 'Customer profile UUID when unit is assigned',
        },

        createdBy: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'created_by',
          comment: 'Staff user UUID from gateway x-user-id',
        },
      },
      {
        sequelize,
        modelName: 'Extinguisher',
        tableName: 'extinguishers',
        paranoid: true,
        underscored: true,
        indexes: [
          { unique: true, fields: ['serial_number'] },
          { fields: ['status'] },
          { fields: ['type'] },
          { fields: ['expiry_date'] },
          { fields: ['is_inventory'] },
          { fields: ['customer_id'] },
          { fields: ['building'] },
          { fields: ['deleted_at'] },
        ],
      }
    );

    return Extinguisher;
  }

  /**
   * JSON shape returned to API clients (camelCase, frontend-compatible aliases).
   * @returns {object}
   */
  toSafeJSON() {
    const row = this.get({ plain: true });
    return {
      id: row.id,
      serialNumber: row.serialNumber,
      productCode: row.productCode ?? null,
      location: row.location,
      storageLocation: row.location,
      building: row.building ?? null,
      floor: row.floor ?? null,
      type: row.type,
      size: row.size ?? null,
      capacity: row.capacity ?? null,
      manufacturer: row.manufacturerName ?? null,
      manufacturerName: row.manufacturerName ?? null,
      installationDate: row.installationDate ?? null,
      lastInspectionDate: row.lastInspectionDate ?? null,
      nextInspectionDate: row.nextInspectionDate ?? null,
      expiryDate: row.expiryDate,
      status: row.status,
      notes: row.notes ?? null,
      stockQty: row.stockQty,
      price: row.price != null ? Number(row.price) : null,
      isInventory: row.isInventory,
      customerId: row.customerId ?? null,
      createdBy: row.createdBy ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt ?? null,
    };
  }
}

module.exports = Extinguisher;
