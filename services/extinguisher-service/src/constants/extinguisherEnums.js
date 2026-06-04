/**
 * I keep extinguisher type and size values here so the DB enum, Joi validators,
 * and the React dropdowns all stay in sync.
 */

/** Stored in DB; labels in the UI are Water, CO2, Foam, Dry Chemical */
const EXTINGUISHER_TYPES = Object.freeze(['water', 'co2', 'foam', 'dry_chemical']);

/** Weight classes we actually stock at TZW LTD */
const EXTINGUISHER_SIZES = Object.freeze(['2.5lbs', '5lbs', '9lbs', '12lbs']);

/** Lifecycle statuses for units in the field and warehouse */
const EXTINGUISHER_STATUSES = Object.freeze([
  'active',
  'expired',
  'expiring_soon',
  'maintenance',
  'decommissioned',
  'pending_inspection',
  'in_stock',
]);

module.exports = {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_SIZES,
  EXTINGUISHER_STATUSES,
};
