/**
 * @file userApi.js
 * User profile endpoints — gateway /api/users/* → user-service
 */

import api from './client';

/** GET /api/users/me */
export async function getMyProfile() {
  const { data } = await api.get('/users/me');
  return data;
}

/** GET /api/users — admin paginated directory */
export async function listUsers(params) {
  const { data } = await api.get('/users', { params });
  return data;
}

/** GET /api/users/:id */
export async function getUser(id) {
  const { data } = await api.get(`/users/${id}`);
  return data;
}

/** PUT /api/users/:id */
export async function updateUser(id, payload) {
  const { data } = await api.put(`/users/${id}`, payload);
  return data;
}

/** DELETE /api/users/:id — admin permanent delete (profile + auth) */
export async function deleteUser(id) {
  const { data } = await api.delete(`/users/${id}`);
  return data;
}
