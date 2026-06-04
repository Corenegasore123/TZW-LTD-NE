/**
 * @file index.js
 * Aggregates route modules for user-service.
 */

const express = require('express');
const userRoutes = require('./user.routes');

const router = express.Router();

/** All profile endpoints live under /users */
router.use('/users', userRoutes);

module.exports = router;
