/**
 * @file notificationApi.js
 * Notification delivery log — gateway /api/notifications/*
 */

import api from './client';

/** GET /api/notifications/unread/count */
export async function getUnreadCount() {
  const { data } = await api.get('/notifications/unread/count');
  return data;
}

/** GET /api/notifications — staff delivery log (admin/inspector) */
export async function listNotifications(params) {
  const { data } = await api.get('/notifications', { params });
  return data;
}
