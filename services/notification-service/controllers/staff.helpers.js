/**
 * Maps notification_logs rows to legacy frontend shapes.
 */

function mapLogToStaffNotification(log) {
  const plain = log.get ? log.get({ plain: true }) : log;
  const templateData = plain.templateData || {};

  return {
    id: plain.id,
    type: 'email',
    title: plain.subject,
    message: templateData.message || plain.subject,
    recipient: plain.recipientEmail,
    reminderType: templateData.reminderType || plain.templateName,
    status: plain.status,
    sentAt: plain.createdAt,
    metadata: templateData,
  };
}

function mapLogToAuditEntry(log) {
  const plain = log.get ? log.get({ plain: true }) : log;

  return {
    id: plain.id,
    action: plain.templateName || 'notification',
    user: {
      email: plain.recipientEmail,
      fullName: plain.recipientEmail,
    },
    entity: plain.subject,
    createdAt: plain.createdAt,
  };
}

module.exports = {
  mapLogToStaffNotification,
  mapLogToAuditEntry,
};
