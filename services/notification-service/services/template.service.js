/**
 * @file template.service.js
 * HTML email template renderer for all supported templateName keys.
 *
 * Templates are plain functions returning HTML strings — no external template engine
 * dependency. Branding uses TZW red (#c41e3a) consistent with the React frontend.
 */

const { AppError } = require('@tzw-ltd/shared');
const { DEFAULT_SUBJECTS } = require('../constants/templates');

/**
 * Escapes user-controlled strings for HTML interpolation.
 * @param {*} value
 * @returns {string}
 */
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Wraps inner body markup in a responsive email shell.
 * @param {string} title
 * @param {string} bodyHtml
 * @returns {string}
 */
function layout(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px;">
          <tr>
            <td style="background:#c41e3a;padding:20px 24px;color:#ffffff;font-size:20px;font-weight:600;">
              TZW Fire Safety
            </td>
          </tr>
          <tr>
            <td style="padding:24px;color:#18181b;font-size:15px;line-height:1.6;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background:#fafafa;color:#71717a;font-size:12px;">
              This message was sent by the Fire Extinguisher Management System. Do not reply to this automated email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Template renderers keyed by templateName.
 * @type {Record<string, (data: object) => string>}
 */
const RENDERERS = {
  welcome_email: (data) =>
    layout(
      'Welcome',
      `<p>Hello ${escapeHtml(data.firstName || 'there')},</p>
       <p>Your TZW Fire Safety account is ready. Sign in with <strong>${escapeHtml(data.email)}</strong> to manage extinguishers, inspections, and certificates.</p>
       <p>We will email you before extinguishers expire so you can stay compliant.</p>`
    ),

  password_reset_otp: (data) =>
    layout(
      'Password reset',
      `<p>Hello ${escapeHtml(data.firstName || 'there')},</p>
       <p>Your password reset code is:</p>
       <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#c41e3a;">${escapeHtml(data.code)}</p>
       <p>This code expires in 5 minutes. If you did not request a reset, ignore this email.</p>`
    ),

  login_otp: (data) =>
    layout(
      'Sign-in verification',
      `<p>Hello ${escapeHtml(data.firstName || 'there')},</p>
       <p>Use this code to finish signing in:</p>
       <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#c41e3a;">${escapeHtml(data.code)}</p>
       <p>This code expires in 5 minutes. If you did not try to sign in, change your password immediately.</p>`
    ),

  inspection_scheduled: (data) =>
    layout(
      'Inspection scheduled',
      `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
       <p>An inspection has been scheduled for extinguisher <strong>${escapeHtml(data.serialNumber || data.extinguisherId || 'N/A')}</strong>.</p>
       <p><strong>Date:</strong> ${escapeHtml(data.scheduledDate || 'TBC')}<br/>
       <strong>Location:</strong> ${escapeHtml(data.location || '—')}</p>`
    ),

  inspection_completed: (data) =>
    layout(
      'Inspection completed',
      `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
       <p>Inspection for <strong>${escapeHtml(data.serialNumber || 'your extinguisher')}</strong> was completed with result: <strong>${escapeHtml(data.result || 'PASS')}</strong>.</p>
       ${data.notes ? `<p>Notes: ${escapeHtml(data.notes)}</p>` : ''}`
    ),

  inspection_failed: (data) =>
    layout(
      'Inspection attention required',
      `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
       <p>Inspection for <strong>${escapeHtml(data.serialNumber || 'your extinguisher')}</strong> requires follow-up.</p>
       <p>${escapeHtml(data.reason || 'Please contact TZW support.')}</p>`
    ),

  maintenance_scheduled: (data) =>
    layout(
      'Maintenance scheduled',
      `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
       <p>Maintenance is scheduled on <strong>${escapeHtml(data.scheduledDate || 'TBC')}</strong> for extinguisher ${escapeHtml(data.serialNumber || '')}.</p>`
    ),

  extinguisher_expiry_30_day: (data) => expiryBody(data, '30 days'),
  extinguisher_expiry_14_day: (data) => expiryBody(data, '14 days'),
  extinguisher_expiry_7_day: (data) => expiryBody(data, '7 days'),
  extinguisher_expiry_final: (data) =>
    layout(
      'Extinguisher expired',
      `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
       <p><strong style="color:#c41e3a;">Urgent:</strong> Extinguisher <strong>${escapeHtml(data.serialNumber || '')}</strong> at ${escapeHtml(data.location || 'your site')} has <strong>expired</strong> (${escapeHtml(data.expiryDate || '')}).</p>
       <p>Service is required immediately to remain compliant.</p>`
    ),

  staff_alert: (data) =>
    layout(
      'Staff alert',
      `<p>${escapeHtml(data.message || 'A system event requires staff attention.')}</p>`
    ),
};

/**
 * Shared copy for expiry reminder templates.
 * @param {object} data
 * @param {string} windowLabel
 * @returns {string}
 */
function expiryBody(data, windowLabel) {
  return layout(
    `Expiry in ${windowLabel}`,
    `<p>Hello ${escapeHtml(data.firstName || 'Customer')},</p>
     <p>Extinguisher <strong>${escapeHtml(data.serialNumber || '')}</strong> (${escapeHtml(data.type || '')}) at ${escapeHtml(data.location || 'your site')} expires in <strong>${windowLabel}</strong> (${escapeHtml(data.expiryDate || '')}).</p>
     <p>Please arrange inspection or replacement with TZW Fire Safety.</p>`
  );
}

/**
 * Renders HTML for a template key.
 * @param {string} templateName
 * @param {object} templateData
 * @returns {{ html: string, subject: string }}
 */
function renderTemplate(templateName, templateData = {}) {
  const renderer = RENDERERS[templateName];
  if (!renderer) {
    throw new AppError(`Unknown email template: ${templateName}`, 400);
  }

  const html = renderer(templateData);
  const subject = DEFAULT_SUBJECTS[templateName] || 'TZW Fire Safety notification';

  return { html, subject };
}

module.exports = {
  renderTemplate,
  escapeHtml,
  layout,
  RENDERERS,
};
