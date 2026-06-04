/**
 * reporting-service routes — gateway mount /api/reports
 */
const { op, bearerSecurity, successResponse } = require('../helpers');

const dateRangeParams = [
  { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
  { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
];

module.exports = {
  '/api/reports/dashboard-summary': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Aggregated dashboard KPIs',
      description: 'Requires role ADMIN or INSPECTOR.',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/reports/inventory': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Inventory breakdown report',
      description: 'By type, size, status, location. Requires ADMIN or INSPECTOR.',
      security: bearerSecurity,
      parameters: [
        { name: 'period', in: 'query', schema: { type: 'string', enum: ['daily', 'monthly', 'yearly'] } },
        { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: { 200: successResponse },
    }),
  },
  '/api/reports/inspections': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Inspections report with extinguisher context',
      security: bearerSecurity,
      parameters: dateRangeParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/reports/compliance': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Compliance and expiry buckets report',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/reports/maintenance': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Maintenance history and cost analytics',
      security: bearerSecurity,
      parameters: dateRangeParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/reports/export': {
    ...op('get', {
      tags: ['Reports'],
      summary: 'Download report as PDF or CSV',
      security: bearerSecurity,
      parameters: [
        {
          name: 'type',
          in: 'query',
          required: true,
          schema: { type: 'string', enum: ['inventory', 'inspection', 'compliance', 'maintenance'] },
        },
        {
          name: 'format',
          in: 'query',
          required: true,
          schema: { type: 'string', enum: ['pdf', 'csv'] },
        },
        ...dateRangeParams,
      ],
      responses: {
        200: { description: 'PDF or CSV file download' },
      },
    }),
  },
};
