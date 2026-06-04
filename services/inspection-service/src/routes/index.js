/**
 * @file index.js
 * Root router — mounts /inspections and /maintenance path prefixes expected by API gateway.
 */

const express = require('express');
const inspectionRoutes = require('./inspection.routes');
const maintenanceRoutes = require('./maintenance.routes');

const router = express.Router();

router.use('/inspections', inspectionRoutes);
router.use('/maintenance', maintenanceRoutes);

/** 404 for unknown API paths under this service */
router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    data: null,
    pagination: null,
  });
});

module.exports = router;
