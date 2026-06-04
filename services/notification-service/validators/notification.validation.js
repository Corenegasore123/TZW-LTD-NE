/**
 * @file notification.validation.js
 * Joi schemas for notification-service HTTP payloads.
 */

const Joi = require('joi');
const { TEMPLATE_NAMES } = require('../constants/templates');

const templateNameSchema = Joi.string()
  .valid(...TEMPLATE_NAMES)
  .required();

/**
 * POST /notifications/send — immediate SMTP dispatch.
 */
const sendNotificationSchema = Joi.object({
  to: Joi.string().email().max(255).required(),
  subject: Joi.string().trim().max(255).optional(),
  templateName: templateNameSchema,
  templateData: Joi.object().unknown(true).default({}),
  triggeredBy: Joi.string().trim().max(80).optional(),
}).unknown(false);

/**
 * POST /notifications/schedule-reminder — persist row for later dispatch.
 */
const scheduleReminderSchema = Joi.object({
  to: Joi.string().email().max(255).required(),
  templateName: templateNameSchema,
  subject: Joi.string().trim().max(255).optional(),
  templateData: Joi.object().unknown(true).default({}),
  reminderType: Joi.string().trim().max(40).optional(),
  userId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
  extinguisherId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
  inspectionId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
  sendAt: Joi.date().iso().greater('now').required(),
}).unknown(false);

/**
 * GET /internal/logs query string
 */
const listLogsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  status: Joi.string().valid('pending', 'sent', 'failed', 'skipped').optional(),
  templateName: Joi.string().valid(...TEMPLATE_NAMES).optional(),
}).unknown(false);

module.exports = {
  sendNotificationSchema,
  scheduleReminderSchema,
  listLogsQuerySchema,
};
