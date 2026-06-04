/**
 * @file inspectionApi.js
 * Inspection scheduling — gateway /api/inspections/*
 */

import api from './client';

export async function listInspections(params) {
  const { data } = await api.get('/inspections', { params });
  return data;
}

export async function listPendingInspections(params) {
  const { data } = await api.get('/inspections/pending', { params });
  return data;
}

export async function getInspection(id) {
  const { data } = await api.get(`/inspections/${id}`);
  return data;
}

export async function createInspection(payload) {
  const { data } = await api.post('/inspections', payload);
  return data;
}

export async function updateInspection(id, payload) {
  const { data } = await api.put(`/inspections/${id}`, payload);
  return data;
}

export async function deleteInspection(id) {
  const { data } = await api.delete(`/inspections/${id}`);
  return data;
}

export async function completeInspection(id, payload) {
  const { data } = await api.post(`/inspections/${id}/complete`, payload);
  return data;
}

export async function listByExtinguisher(extinguisherId, params) {
  const { data } = await api.get(`/inspections/extinguisher/${extinguisherId}`, { params });
  return data;
}
