/**
 * @file index.js
 * Aggregates route modules for extinguisher-service.
 */

const express = require('express');
const extinguisherRoutes = require('./extinguisher.routes');

const router = express.Router();

/** Core extinguisher CRUD and internal reporting endpoint. */
router.use('/extinguishers', extinguisherRoutes);

module.exports = router;
