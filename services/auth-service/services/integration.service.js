/**
 * @file integration.service.js
 * Outbound HTTP to user-service and notification-service.
 *
 * Cross-service communication only ÔÇö never query user_db from auth-service.
 */

const { createInternalHttpClient } = require('@tzw-ltd/shared');
const {
  USER_SERVICE_URL,
  NOTIFICATION_SERVICE_URL,
  INTERNAL_SERVICE_SECRET,
} = require('../config/env');

/**
 * Builds axios client with optional internal secret header.
 * @param {string} baseURL
 * @param {import('winston').Logger} logger
 */
function buildClient(baseURL, logger) {
  const headers = {};
  if (INTERNAL_SERVICE_SECRET) {
    headers['x-internal-secret'] = INTERNAL_SERVICE_SECRET;
  }

  return createInternalHttpClient({
    baseURL,
    serviceName: 'auth-service-outbound',
    logger,
    defaultHeaders: headers,
  });
}

/**
 * Creates user profile in user-service after successful registration.
 * Maps firstName/lastName to fullName expected by user-service validation.
 *
 * @param {import('winston').Logger} logger
 * @param {object} payload
 * @param {string} payload.id
 * @param {string} payload.email
 * @param {string} payload.firstName
 * @param {string} payload.lastName
 * @param {string} payload.role
 * @param {string|null} [payload.phone]
 */
async function createUserProfile(logger, payload) {
  const client = buildClient(USER_SERVICE_URL, logger);
  const fullName = `${payload.firstName} ${payload.lastName}`.trim();

  await client.post('/users/internal', {
    id: payload.id,
    email: payload.email,
    fullName,
    phone: payload.phone || null,
    role: payload.role,
  });
}

/**
 * Sends welcome email via notification-service.
 * @param {import('winston').Logger} logger
 * @param {string} email
 * @param {string} firstName
 */
async function sendWelcomeEmail(logger, email, firstName) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to: email,
    subject: 'Welcome to TZW LTD',
    templateName: 'welcome_email',
    templateData: { firstName, email },
  });
}

/**
 * Sends password reset OTP email.
 * @param {import('winston').Logger} logger
 * @param {string} email
 * @param {string} firstName
 * @param {string} code - Plain 6-digit OTP (only in transit to notification service)
 */
async function sendPasswordResetOtp(logger, email, firstName, code) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to: email,
    subject: 'Your password reset code',
    templateName: 'password_reset_otp',
    templateData: { firstName, email, code },
  });
}

/**
 * Sends the login two-factor OTP email.
 * @param {import('winston').Logger} logger
 * @param {string} email
 * @param {string} firstName
 * @param {string} code - Plain 6-digit OTP (only in transit to notification service)
 */
async function sendLoginOtp(logger, email, firstName, code) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to: email,
    subject: 'Your sign-in verification code',
    templateName: 'login_otp',
    templateData: { firstName, email, code },
  });
}

/**
 * Sends account email verification OTP after registration.
 */
async function sendAccountVerifyOtp(logger, email, firstName, code) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to: email,
    subject: 'Verify your TZW LTD account',
    templateName: 'login_otp',
    templateData: { firstName, email, code },
  });
}

module.exports = {
  createUserProfile,
  sendWelcomeEmail,
  sendPasswordResetOtp,
  sendLoginOtp,
  sendAccountVerifyOtp,
};
