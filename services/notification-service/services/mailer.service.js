/**
 * @file mailer.service.js
 * nodemailer transport factory and send helper.
 *
 * When SMTP_HOST is unset, uses a JSON transport that logs the message to Winston
 * instead of contacting a real MTA — safe for docker-compose without Mailhog.
 */

const nodemailer = require('nodemailer');
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_TLS_REJECT_UNAUTHORIZED,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
} = require('../config/env');

/** @type {import('nodemailer').Transporter|null} */
let cachedTransport = null;

/**
 * Builds or returns singleton nodemailer transporter.
 * @param {import('winston').Logger} logger
 * @returns {import('nodemailer').Transporter}
 */
function getTransport(logger) {
  if (cachedTransport) {
    return cachedTransport;
  }

  if (SMTP_HOST) {
    // Port 465 = implicit TLS; port 587 = STARTTLS (secure must be false)
    const secure = SMTP_PORT === 465 ? true : SMTP_PORT === 587 ? false : SMTP_SECURE;

    cachedTransport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure,
      requireTLS: !secure,
      auth:
        SMTP_USER && SMTP_PASS
          ? {
              user: SMTP_USER,
              pass: SMTP_PASS,
            }
          : undefined,
      tls: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: SMTP_TLS_REJECT_UNAUTHORIZED,
      },
    });
    logger.info('SMTP transport configured', {
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure,
      rejectUnauthorized: SMTP_TLS_REJECT_UNAUTHORIZED,
      from: SMTP_FROM,
      user: SMTP_USER || '(none)',
    });
  } else {
    /** Dev fallback — prints RFC822-like JSON to logs */
    cachedTransport = nodemailer.createTransport({
      jsonTransport: true,
    });
    logger.warn(
      'SMTP_HOST not set — using nodemailer jsonTransport (emails are logged, not delivered)'
    );
  }

  return cachedTransport;
}

/**
 * Sends HTML email via configured transport.
 *
 * @param {import('winston').Logger} logger
 * @param {object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 * @returns {Promise<{ messageId: string|null, preview: string|null }>}
 */
/**
 * Clears cached transporter (e.g. after SMTP failure so next send rebuilds).
 */
function resetTransport() {
  cachedTransport = null;
}

async function sendMail(logger, { to, subject, html }) {
  const transport = getTransport(logger);

  const info = await transport.sendMail({
    from: SMTP_FROM,
    to,
    subject,
    html,
  });

  let messageId = info.messageId || null;
  let preview = null;

  /** jsonTransport returns the message as a string in info.message */
  if (!SMTP_HOST && info.message) {
    try {
      const parsed = typeof info.message === 'string' ? JSON.parse(info.message) : info.message;
      preview = parsed?.subject || subject;
      logger.info('Email preview (dev transport)', {
        to: parsed?.to || to,
        subject: parsed?.subject || subject,
      });
    } catch {
      preview = subject;
    }
  }

  return { messageId, preview };
}

module.exports = {
  getTransport,
  resetTransport,
  sendMail,
};
