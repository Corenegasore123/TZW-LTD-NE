/**
 * Merges all service path modules into one OpenAPI paths map.
 */
const { mergePaths } = require('../helpers');
const gatewayPaths = require('./gateway');
const authPaths = require('./auth');
const usersPaths = require('./users');
const extinguishersPaths = require('./extinguishers');
const inspectionsPaths = require('./inspections');
const maintenancePaths = require('./maintenance');
const notificationsPaths = require('./notifications');
const notificationInternalPaths = require('./notification-internal');
const healthServicesPaths = require('./health-services');
const reportsPaths = require('./reports');

const allPaths = mergePaths(
  gatewayPaths,
  authPaths,
  usersPaths,
  extinguishersPaths,
  inspectionsPaths,
  maintenancePaths,
  notificationsPaths,
  notificationInternalPaths,
  healthServicesPaths,
  reportsPaths,
);

module.exports = { allPaths };
