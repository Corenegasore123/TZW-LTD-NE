/**
 * @file templates.js
 * Registry of supported email template keys for POST /notifications/send.
 *
 * Each key maps to a render function in services/template.service.js.
 * auth-service uses: welcome_email, password_reset_otp
 * Daily cron uses expiry/inspection templates returned by peer services.
 */

/** @typedef {string} TemplateName */

/**
 * All template names accepted by Joi validation on /notifications/send.
 * @type {TemplateName[]}
 */
const TEMPLATE_NAMES = [
  /** Sent after successful registration (auth-service integration) */
  'welcome_email',
  /** Six-digit OTP for password reset */
  'password_reset_otp',
  /** Six-digit OTP for login two-factor verification */
  'login_otp',
  /** Inspector assigned a new inspection date */
  'inspection_scheduled',
  /** Inspection marked complete — customer summary */
  'inspection_completed',
  /** Inspection failed or requires follow-up */
  'inspection_failed',
  /** Maintenance visit booked */
  'maintenance_scheduled',
  /** Extinguisher expiry reminder — 30 days before */
  'extinguisher_expiry_30_day',
  /** Extinguisher expiry reminder — 14 days before */
  'extinguisher_expiry_14_day',
  /** Extinguisher expiry reminder — 7 days before */
  'extinguisher_expiry_7_day',
  /** Extinguisher past expiry date */
  'extinguisher_expiry_final',
  /** Generic staff alert */
  'staff_alert',
];

/**
 * Default email subjects when caller omits `subject` on /notifications/send.
 * @type {Record<TemplateName, string>}
 */
const DEFAULT_SUBJECTS = {
  welcome_email: 'Welcome to TZW Fire Safety',
  password_reset_otp: 'Your password reset code',
  login_otp: 'Your sign-in verification code',
  inspection_scheduled: 'Inspection scheduled — TZW Fire Safety',
  inspection_completed: 'Inspection completed',
  inspection_failed: 'Inspection requires attention',
  maintenance_scheduled: 'Maintenance visit scheduled',
  extinguisher_expiry_30_day: 'Reminder: extinguisher expires in 30 days',
  extinguisher_expiry_14_day: 'Reminder: extinguisher expires in 14 days',
  extinguisher_expiry_7_day: 'Reminder: extinguisher expires in 7 days',
  extinguisher_expiry_final: 'Urgent: extinguisher has expired',
  staff_alert: 'TZW Fire Safety — staff notification',
};

/**
 * Maps peer-service reminderType strings to template keys.
 * Used by daily cron when normalizing extinguisher/inspection payloads.
 * @type {Record<string, TemplateName>}
 */
const REMINDER_TYPE_TO_TEMPLATE = {
  '30_day': 'extinguisher_expiry_30_day',
  '14_day': 'extinguisher_expiry_14_day',
  '7_day': 'extinguisher_expiry_7_day',
  final_warning: 'extinguisher_expiry_final',
  inspection_scheduled: 'inspection_scheduled',
  inspection_completed: 'inspection_completed',
  inspection_failed: 'inspection_failed',
  maintenance_scheduled: 'maintenance_scheduled',
};

module.exports = {
  TEMPLATE_NAMES,
  DEFAULT_SUBJECTS,
  REMINDER_TYPE_TO_TEMPLATE,
};
