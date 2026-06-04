/**
 * inspection-service routes — gateway mount /api/inspections
 */
const {
  op,
  bearerSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
} = require('../helpers');

module.exports = {
  '/api/inspections/internal/all': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'Export all inspections',
      description: 'Used by reporting-service.',
      security: internalSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/inspections/pending': {
    ...op('get', {
      tags: ['Inspections'],
      summary: 'List overdue scheduled inspections',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/inspections/assigned-equipment': {
    ...op('get', {
      tags: ['Inspections'],
      summary: 'Equipment assigned to inspector (or full fleet for admin)',
      description: 'Requires role ADMIN or INSPECTOR.',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/inspections/extinguisher/{extinguisherId}': {
    ...op('get', {
      tags: ['Inspections'],
      summary: 'Inspection history for one extinguisher',
      security: bearerSecurity,
      parameters: [uuidPathParam('extinguisherId', 'Extinguisher UUID')],
      responses: { 200: successResponse },
    }),
  },
  '/api/inspections': {
    get: {
      tags: ['Inspections'],
      summary: 'List inspections (paginated)',
      security: bearerSecurity,
      parameters: [
        ...paginationParams,
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string' } },
        { name: 'extinguisherId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        { name: 'inspectorId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['scheduledDate', 'createdAt', 'status', 'completedDate'] } },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'] } },
      ],
      responses: { 200: successResponse },
    },
    post: {
      tags: ['Inspections'],
      summary: 'Schedule inspection and assign inspector',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['extinguisherId', 'inspectorId', 'scheduledDate'],
              properties: {
                extinguisherId: { type: 'string', format: 'uuid' },
                inspectorId: { type: 'string', format: 'uuid' },
                scheduledDate: { type: 'string', format: 'date' },
                scheduledTime: { type: 'string' },
                maintenanceId: { type: 'string', format: 'uuid', description: 'Link pending maintenance request' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse },
    },
  },
  '/api/inspections/{id}/complete': {
    ...op('post', {
      tags: ['Inspections'],
      summary: 'Complete inspection and sync extinguisher compliance',
      description: 'Requires role ADMIN or INSPECTOR.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id', 'Inspection UUID')],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['result'],
              properties: {
                result: { type: 'string', enum: ['pass', 'fail', 'conditional'] },
                findings: { type: 'string' },
                recommendations: { type: 'string' },
                completedDate: { type: 'string', format: 'date' },
                nextInspectionDate: { type: 'string', format: 'date' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/inspections/{id}': {
    get: {
      tags: ['Inspections'],
      summary: 'Get inspection by id',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse, 404: { description: 'Not found' } },
    },
    put: {
      tags: ['Inspections'],
      summary: 'Update scheduled inspection',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                inspectorId: { type: 'string', format: 'uuid' },
                scheduledDate: { type: 'string', format: 'date' },
                scheduledTime: { type: 'string' },
                status: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    },
    delete: {
      tags: ['Inspections'],
      summary: 'Cancel/delete inspection',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    },
  },
};
