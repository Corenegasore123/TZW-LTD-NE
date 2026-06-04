/**
 * @file enrichment.js
 * Maps UUID references to human-readable labels for reports and exports.
 */

/**
 * @param {object[]} profiles
 * @returns {Map<string, object>}
 */
function buildProfileMap(profiles) {
  const map = new Map();
  for (const p of profiles || []) {
    if (p?.id) map.set(String(p.id), p);
  }
  return map;
}

/**
 * @param {object[]} extinguishers
 * @returns {Map<string, object>}
 */
function buildExtinguisherMap(extinguishers) {
  const map = new Map();
  for (const e of extinguishers || []) {
    if (e?.id) map.set(String(e.id), e);
  }
  return map;
}

/**
 * @param {object|null|undefined} ext
 * @returns {string}
 */
function formatLocation(ext) {
  if (!ext) return '—';
  const parts = [ext.building, ext.location, ext.floor].filter(Boolean);
  return parts.length ? parts.join(' · ') : '—';
}

/**
 * @param {object} insp
 * @param {Map<string, object>} extMap
 * @param {Map<string, object>} profileMap
 */
function toInspectionDisplayRow(insp, extMap, profileMap) {
  const ext = extMap.get(String(insp.extinguisherId));
  const inspector = profileMap.get(String(insp.inspectorId));
  return {
    serialNumber: ext?.serialNumber ?? '—',
    equipmentType: ext?.type ?? '—',
    location: formatLocation(ext),
    inspector: inspector?.fullName || inspector?.email || 'Unassigned',
    scheduledDate: insp.scheduledDate ?? '—',
    scheduledTime: insp.scheduledTime ?? '—',
    status: insp.status ?? '—',
    result: insp.result ?? '—',
    completedDate: insp.completedDate ?? '—',
    findings: insp.findings || '—',
    recommendations: insp.recommendations || '—',
  };
}

/**
 * @param {object} row
 * @param {Map<string, object>} extMap
 * @param {Map<string, object>} profileMap
 */
function toMaintenanceDisplayRow(row, extMap, profileMap) {
  const ext = extMap.get(String(row.extinguisherId));
  const tech = profileMap.get(String(row.technicianId));
  const customer = profileMap.get(String(row.customerId));
  return {
    serialNumber: ext?.serialNumber ?? '—',
    location: formatLocation(ext),
    serviceType: row.serviceType || row.type || '—',
    actionTaken: row.actionTaken || row.description || '—',
    maintenanceDate: row.maintenanceDate ?? '—',
    scheduledDate: row.scheduledDate ?? '—',
    status: row.status ?? '—',
    cost: row.cost != null ? String(row.cost) : '—',
    technician: tech?.fullName || tech?.email || '—',
    customer: customer?.fullName || customer?.email || '—',
  };
}

/**
 * @param {object} ext
 */
function toInventoryDisplayRow(ext) {
  return {
    serialNumber: ext.serialNumber ?? '—',
    type: ext.type ?? '—',
    status: ext.status ?? '—',
    location: formatLocation(ext),
    expiryDate: ext.expiryDate ?? '—',
    stockQty: ext.stockQty ?? '—',
  };
}

module.exports = {
  buildProfileMap,
  buildExtinguisherMap,
  formatLocation,
  toInspectionDisplayRow,
  toMaintenanceDisplayRow,
  toInventoryDisplayRow,
};
