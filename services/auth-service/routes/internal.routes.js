const express = require('express');
const Joi = require('joi');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { internalOnly } = require('../middleware/internalOnly');
const controller = require('../controllers/internal.controller');

const router = express.Router();

const userIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

router.delete(
  '/users/:id',
  internalOnly(),
  validate(userIdParamSchema, 'params'),
  asyncHandler(controller.deleteUser)
);

module.exports = router;
