/**
 * @file extinguisherApi.js
 * Extinguisher inventory — gateway /api/extinguishers/*
 */

import api from './client';

export async function listExtinguishers(params) {
  const { data } = await api.get('/extinguishers', { params });
  return data;
}

export async function getExtinguisher(id) {
  const { data } = await api.get(`/extinguishers/${id}`);
  return data;
}

export async function createExtinguisher(payload) {
  const { data } = await api.post('/extinguishers', payload);
  return data;
}

export async function updateExtinguisher(id, payload) {
  const { data } = await api.put(`/extinguishers/${id}`, payload);
  return data;
}

export async function deleteExtinguisher(id) {
  const { data } = await api.delete(`/extinguishers/${id}`);
  return data;
}

export async function listExpired() {
  const { data } = await api.get('/extinguishers/expired');
  return data;
}

export async function listExpiringSoon() {
  const { data } = await api.get('/extinguishers/expiring-soon');
  return data;
}
