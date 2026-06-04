/**
 * Human-readable report preview columns (no UUID fields).
 */

const COLUMN_LABELS = {
  serialNumber: 'Serial',
  equipmentType: 'Type',
  location: 'Location',
  inspector: 'Inspector',
  scheduledDate: 'Scheduled',
  scheduledTime: 'Time',
  status: 'Status',
  result: 'Result',
  completedDate: 'Completed',
  findings: 'Findings',
  recommendations: 'Notes',
  serviceType: 'Service',
  actionTaken: 'Work performed',
  maintenanceDate: 'Service date',
  cost: 'Cost',
  technician: 'Technician',
  customer: 'Customer',
  type: 'Type',
  expiryDate: 'Expiry',
  stockQty: 'Stock',
  building: 'Building',
  bucket: 'Bucket',
  count: 'Count',
  category: 'Category',
  metric: 'Metric',
  value: 'Value',
  name: 'Category',
  label: 'Label',
};

const HIDDEN_KEYS = new Set([
  'id',
  'extinguisherId',
  'inspectorId',
  'inspectionId',
  'technicianId',
  'customerId',
  'createdAt',
  'updatedAt',
]);

/**
 * @param {string} key
 */
export function formatColumnLabel(key) {
  return COLUMN_LABELS[key] || String(key).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * @param {object[]} rows
 */
export function pickDisplayColumns(rows) {
  if (!rows?.length) return [];
  const keys = Object.keys(rows[0]).filter((k) => !HIDDEN_KEYS.has(k));
  return keys.slice(0, 8);
}

/**
 * @param {object} preview
 * @param {string} activeType
 * @returns {object[]}
 */
export function tableRowsFromReportPreview(preview, activeType) {
  if (!preview) return [];

  if (Array.isArray(preview.displayRecords) && preview.displayRecords.length > 0) {
    return preview.displayRecords;
  }

  if (activeType === 'compliance') {
    if (Array.isArray(preview.expiredExtinguishers) && preview.expiredExtinguishers.length > 0) {
      return preview.expiredExtinguishers.map((e) => ({
        serialNumber: e.serialNumber,
        building: e.building,
        location: e.location,
        expiryDate: e.expiryDate,
        status: e.status,
      }));
    }
    const buckets = preview.expiringBuckets;
    if (buckets) {
      return [
        { bucket: 'Expired', count: preview.summary?.expired ?? 0 },
        { bucket: 'Expiring ≤30 days', count: buckets.within30Days ?? 0 },
        { bucket: 'Expiring 31–60 days', count: buckets.within60Days ?? 0 },
        { bucket: 'Expiring 61–90 days', count: buckets.within90Days ?? 0 },
      ];
    }
  }

  if (activeType === 'maintenance' && preview.summary && typeof preview.summary === 'object') {
    return Object.entries(preview.summary).map(([metric, value]) => ({ metric, value }));
  }

  for (const key of ['byType', 'byStatus', 'bySize', 'byLocation']) {
    const block = preview[key];
    if (block && typeof block === 'object') {
      return Object.entries(block).map(([name, value]) => ({ category: key, name, value }));
    }
  }

  if (preview.summary && typeof preview.summary === 'object') {
    return Object.entries(preview.summary).map(([metric, value]) => ({ metric, value }));
  }

  if (preview.total != null) {
    return [{ metric: 'Total records', value: preview.total }];
  }

  return [];
}
