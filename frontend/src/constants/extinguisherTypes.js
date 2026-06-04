/**
 * Extinguisher type/size options for forms — must match extinguisher-service enums.
 */

export const EXTINGUISHER_TYPES = ['water', 'co2', 'foam', 'dry_chemical'];

export const EXTINGUISHER_TYPE_LABELS = {
  water: 'Water',
  co2: 'CO2',
  foam: 'Foam',
  dry_chemical: 'Dry Chemical',
};

export const EXTINGUISHER_SIZES = ['2.5lbs', '5lbs', '9lbs', '12lbs'];

/** Must match extinguisher-service EXTINGUISHER_STATUSES */
export const EXTINGUISHER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'expiring_soon', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' },
  { value: 'pending_inspection', label: 'Pending inspection' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'decommissioned', label: 'Decommissioned' },
];

export const formatExtinguisherType = (type) => EXTINGUISHER_TYPE_LABELS[type] || type || '—';

export const formatExtinguisherSize = (size) => size || '—';

export const formatPrice = (value) => {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-RW', {
    style: 'currency',
    currency: 'RWF',
    maximumFractionDigits: 0,
  }).format(Number(value));
};
