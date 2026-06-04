/**
 * @file staff.controller.js
 * Gateway-authenticated reads for admin/inspector/user portals.
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const { listNotificationLogs } = require('../services/notification.service');
const { mapLogToStaffNotification, mapLogToAuditEntry } = require('./staff.helpers');

/** GET /notifications/unread/count */
async function unreadCount(req, res) {
  return sendSuccess(res, {
    message: 'Unread count',
    data: { unreadCount: 0 },
  });
}

/** GET /notifications — staff delivery log */
async function listForStaff(req, res) {
  const query = { ...req.query };
  if (req.user?.role === 'USER' && req.user?.email) {
    query.recipientEmail = req.user.email;
  }

  const { rows, pagination } = await listNotificationLogs(query);
  const notifications = rows.map(mapLogToStaffNotification);

  return sendSuccess(res, {
    message: 'Notification delivery log',
    data: { notifications },
    pagination,
  });
}

/** GET /notifications/audit — audit-style view of the same log */
async function listAuditFromLogs(req, res) {
  const { rows, pagination } = await listNotificationLogs({
    ...req.query,
    limit: req.query.limit || 50,
  });
  const logs = rows.map(mapLogToAuditEntry);

  return sendSuccess(res, {
    message: 'Audit log',
    data: { logs },
    pagination,
  });
}

module.exports = {
  unreadCount,
  listForStaff,
  listAuditFromLogs,
};
