/**
 * Canonical list of every HTTP route in FEMS — used to validate the unified Swagger spec.
 * Gateway paths use the /api prefix; direct service paths omit it.
 */

/** @type {readonly { method: string, gateway: string, service?: string, servicePort?: number, tag: string, internal?: boolean }[]} */
const ROUTE_MANIFEST = [
  // Gateway
  { method: 'GET', gateway: '/health', tag: 'Gateway' },
  { method: 'GET', gateway: '/api-docs', tag: 'Gateway' },
  { method: 'GET', gateway: '/api-docs.json', tag: 'Gateway' },

  // Auth — auth-service :5001
  { method: 'POST', gateway: '/api/auth/register', service: '/auth/register', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/login', service: '/auth/login', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/verify-login-otp', service: '/auth/verify-login-otp', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/verify-account-otp', service: '/auth/verify-account-otp', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/resend-account-verify-otp', service: '/auth/resend-account-verify-otp', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/resend-login-otp', service: '/auth/resend-login-otp', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/refresh-token', service: '/auth/refresh-token', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/logout', service: '/auth/logout', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/forgot-password', service: '/auth/forgot-password', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/reset-password', service: '/auth/reset-password', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/change-password', service: '/auth/change-password', servicePort: 5001, tag: 'Auth' },
  { method: 'GET', gateway: '/api/auth/me', service: '/auth/me', servicePort: 5001, tag: 'Auth' },
  { method: 'POST', gateway: '/api/auth/admin/staff', service: '/auth/admin/staff', servicePort: 5001, tag: 'Auth Admin' },
  { method: 'GET', gateway: '/api/auth/settings', service: '/auth/settings', servicePort: 5001, tag: 'Auth Admin' },
  { method: 'PUT', gateway: '/api/auth/settings/{key}', service: '/auth/settings/{key}', servicePort: 5001, tag: 'Auth Admin' },
  { method: 'GET', gateway: '/api/auth/audit-logs', service: '/auth/audit-logs', servicePort: 5001, tag: 'Auth Admin' },
  { method: 'PATCH', gateway: '/api/auth/internal/users/{id}/active', service: '/auth/internal/users/{id}/active', servicePort: 5001, tag: 'Internal (mesh only)', internal: true },
  { method: 'PATCH', gateway: '/api/auth/internal/users/{id}/role', service: '/auth/internal/users/{id}/role', servicePort: 5001, tag: 'Internal (mesh only)', internal: true },
  { method: 'DELETE', gateway: '/api/auth/internal/users/{id}', service: '/auth/internal/users/{id}', servicePort: 5001, tag: 'Internal (mesh only)', internal: true },

  // Users — user-service :5002
  { method: 'GET', gateway: '/api/users/internal/all', service: '/users/internal/all', servicePort: 5002, tag: 'Internal (mesh only)', internal: true },
  { method: 'POST', gateway: '/api/users/internal', service: '/users/internal', servicePort: 5002, tag: 'Internal (mesh only)', internal: true },
  { method: 'GET', gateway: '/api/users/me', service: '/users/me', servicePort: 5002, tag: 'Users' },
  { method: 'GET', gateway: '/api/users', service: '/users', servicePort: 5002, tag: 'Users' },
  { method: 'POST', gateway: '/api/users/{id}/promote-inspector', service: '/users/{id}/promote-inspector', servicePort: 5002, tag: 'Users' },
  { method: 'POST', gateway: '/api/users/{id}/deactivate', service: '/users/{id}/deactivate', servicePort: 5002, tag: 'Users' },
  { method: 'POST', gateway: '/api/users/{id}/activate', service: '/users/{id}/activate', servicePort: 5002, tag: 'Users' },
  { method: 'GET', gateway: '/api/users/{id}', service: '/users/{id}', servicePort: 5002, tag: 'Users' },
  { method: 'PUT', gateway: '/api/users/{id}', service: '/users/{id}', servicePort: 5002, tag: 'Users' },
  { method: 'DELETE', gateway: '/api/users/{id}', service: '/users/{id}', servicePort: 5002, tag: 'Users' },

  // Extinguishers — :5003
  { method: 'GET', gateway: '/api/extinguishers/internal/all', service: '/extinguishers/internal/all', servicePort: 5003, tag: 'Internal (mesh only)', internal: true },
  { method: 'GET', gateway: '/api/extinguishers/expired', service: '/extinguishers/expired', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'GET', gateway: '/api/extinguishers/expiring-soon', service: '/extinguishers/expiring-soon', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'GET', gateway: '/api/extinguishers', service: '/extinguishers', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'POST', gateway: '/api/extinguishers', service: '/extinguishers', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'POST', gateway: '/api/extinguishers/{id}/assign-customer', service: '/extinguishers/{id}/assign-customer', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'PUT', gateway: '/api/extinguishers/{id}/compliance', service: '/extinguishers/{id}/compliance', servicePort: 5003, tag: 'Internal (mesh only)', internal: true },
  { method: 'GET', gateway: '/api/extinguishers/{id}', service: '/extinguishers/{id}', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'PUT', gateway: '/api/extinguishers/{id}', service: '/extinguishers/{id}', servicePort: 5003, tag: 'Extinguishers' },
  { method: 'DELETE', gateway: '/api/extinguishers/{id}', service: '/extinguishers/{id}', servicePort: 5003, tag: 'Extinguishers' },

  // Inspections — :5004
  { method: 'GET', gateway: '/api/inspections/internal/all', service: '/inspections/internal/all', servicePort: 5004, tag: 'Internal (mesh only)', internal: true },
  { method: 'GET', gateway: '/api/inspections/pending', service: '/inspections/pending', servicePort: 5004, tag: 'Inspections' },
  { method: 'GET', gateway: '/api/inspections/assigned-equipment', service: '/inspections/assigned-equipment', servicePort: 5004, tag: 'Inspections' },
  { method: 'GET', gateway: '/api/inspections/extinguisher/{extinguisherId}', service: '/inspections/extinguisher/{extinguisherId}', servicePort: 5004, tag: 'Inspections' },
  { method: 'GET', gateway: '/api/inspections', service: '/inspections', servicePort: 5004, tag: 'Inspections' },
  { method: 'POST', gateway: '/api/inspections', service: '/inspections', servicePort: 5004, tag: 'Inspections' },
  { method: 'POST', gateway: '/api/inspections/{id}/complete', service: '/inspections/{id}/complete', servicePort: 5004, tag: 'Inspections' },
  { method: 'GET', gateway: '/api/inspections/{id}', service: '/inspections/{id}', servicePort: 5004, tag: 'Inspections' },
  { method: 'PUT', gateway: '/api/inspections/{id}', service: '/inspections/{id}', servicePort: 5004, tag: 'Inspections' },
  { method: 'DELETE', gateway: '/api/inspections/{id}', service: '/inspections/{id}', servicePort: 5004, tag: 'Inspections' },

  // Maintenance — :5004
  { method: 'GET', gateway: '/api/maintenance/internal/all', service: '/maintenance/internal/all', servicePort: 5004, tag: 'Internal (mesh only)', internal: true },
  { method: 'POST', gateway: '/api/maintenance/appointments', service: '/maintenance/appointments', servicePort: 5004, tag: 'Maintenance' },
  { method: 'GET', gateway: '/api/maintenance/eligible-equipment', service: '/maintenance/eligible-equipment', servicePort: 5004, tag: 'Maintenance' },
  { method: 'GET', gateway: '/api/maintenance/extinguisher/{extinguisherId}', service: '/maintenance/extinguisher/{extinguisherId}', servicePort: 5004, tag: 'Maintenance' },
  { method: 'GET', gateway: '/api/maintenance', service: '/maintenance', servicePort: 5004, tag: 'Maintenance' },
  { method: 'POST', gateway: '/api/maintenance', service: '/maintenance', servicePort: 5004, tag: 'Maintenance' },
  { method: 'GET', gateway: '/api/maintenance/{id}', service: '/maintenance/{id}', servicePort: 5004, tag: 'Maintenance' },

  // Reports — :5005
  { method: 'GET', gateway: '/api/reports/dashboard-summary', service: '/reports/dashboard-summary', servicePort: 5005, tag: 'Reports' },
  { method: 'GET', gateway: '/api/reports/inventory', service: '/reports/inventory', servicePort: 5005, tag: 'Reports' },
  { method: 'GET', gateway: '/api/reports/inspections', service: '/reports/inspections', servicePort: 5005, tag: 'Reports' },
  { method: 'GET', gateway: '/api/reports/compliance', service: '/reports/compliance', servicePort: 5005, tag: 'Reports' },
  { method: 'GET', gateway: '/api/reports/maintenance', service: '/reports/maintenance', servicePort: 5005, tag: 'Reports' },
  { method: 'GET', gateway: '/api/reports/export', service: '/reports/export', servicePort: 5005, tag: 'Reports' },

  // Notifications staff (gateway + service :5006)
  { method: 'GET', gateway: '/api/notifications/unread/count', service: '/notifications/unread/count', servicePort: 5006, tag: 'Notifications' },
  { method: 'POST', gateway: '/api/notifications/read-all', service: '/notifications/read-all', servicePort: 5006, tag: 'Notifications' },
  { method: 'POST', gateway: '/api/notifications/{id}/read', service: '/notifications/{id}/read', servicePort: 5006, tag: 'Notifications' },
  { method: 'GET', gateway: '/api/notifications', service: '/notifications', servicePort: 5006, tag: 'Notifications' },
  { method: 'GET', gateway: '/api/notifications/logs', service: '/notifications/logs', servicePort: 5006, tag: 'Notifications' },
  { method: 'POST', gateway: '/api/notifications/send', service: '/notifications/send', servicePort: 5006, tag: 'Internal (mesh only)', internal: true },
  { method: 'POST', gateway: '/api/notifications/schedule-reminder', service: '/notifications/schedule-reminder', servicePort: 5006, tag: 'Internal (mesh only)', internal: true },

  // Notification-service direct-only internal mount (:5006, not under /api)
  { method: 'GET', gateway: '/internal/templates', service: '/internal/templates', servicePort: 5006, tag: 'Internal (mesh only)', internal: true },
  { method: 'GET', gateway: '/internal/logs', service: '/internal/logs', servicePort: 5006, tag: 'Internal (mesh only)', internal: true },
  { method: 'POST', gateway: '/internal/cron/daily-reminders', service: '/internal/cron/daily-reminders', servicePort: 5006, tag: 'Internal (mesh only)', internal: true },

  // Per-service health (documented as /service-health/{name} → GET /health on that port)
  { method: 'GET', gateway: '/service-health/auth-service', service: '/health', servicePort: 5001, tag: 'Service Health' },
  { method: 'GET', gateway: '/service-health/user-service', service: '/health', servicePort: 5002, tag: 'Service Health' },
  { method: 'GET', gateway: '/service-health/extinguisher-service', service: '/health', servicePort: 5003, tag: 'Service Health' },
  { method: 'GET', gateway: '/service-health/inspection-service', service: '/health', servicePort: 5004, tag: 'Service Health' },
  { method: 'GET', gateway: '/service-health/reporting-service', service: '/health', servicePort: 5005, tag: 'Service Health' },
  { method: 'GET', gateway: '/service-health/notification-service', service: '/health', servicePort: 5006, tag: 'Service Health' },
];

module.exports = { ROUTE_MANIFEST };
