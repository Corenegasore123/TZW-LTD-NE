/**
 * @file reportApi.js
 * Aggregated reporting — gateway /api/reports/* → reporting-service (no DB)
 */

import api from './client';

export async function getDashboardSummary() {
  const { data } = await api.get('/reports/dashboard-summary');
  return data;
}

export async function getInventoryReport(params) {
  const { data } = await api.get('/reports/inventory', { params });
  return data;
}

export async function getInspectionsReport(params) {
  const { data } = await api.get('/reports/inspections', { params });
  return data;
}

export async function getComplianceReport() {
  const { data } = await api.get('/reports/compliance');
  return data;
}

export async function getMaintenanceReport(params) {
  const { data } = await api.get('/reports/maintenance', { params });
  return data;
}

/**
 * GET /api/reports/export — binary PDF or CSV download
 * @param {object} params - type, format, startDate, endDate
 */
export async function exportReport(params) {
  const response = await api.get('/reports/export', {
    params,
    responseType: 'blob',
  });
  return response;
}
