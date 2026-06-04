/**
 * @file maintenanceApi.js
 * Maintenance logs — gateway /api/maintenance/* → inspection-service
 */

import api from './client';

export async function listMaintenance(params) {
  const { data } = await api.get('/maintenance', { params });
  return data;
}

export async function getMaintenance(id) {
  const { data } = await api.get(`/maintenance/${id}`);
  return data;
}

export async function createMaintenanceLog(payload) {
  const { data } = await api.post('/maintenance', payload);
  return data;
}

export async function createAppointment(payload) {
  const { data } = await api.post('/maintenance/appointments', payload);
  return data;
}

export async function listByExtinguisher(extinguisherId, params) {
  const { data } = await api.get(`/maintenance/extinguisher/${extinguisherId}`, { params });
  return data;
}
