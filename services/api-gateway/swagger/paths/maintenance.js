/**
 * maintenance routes — inspection-service, gateway mount /api/maintenance
 */
const {
  op,
  bearerSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
  successResponseWithExample,
  errorResponse,
  maintenanceListExample,
  eligibleEquipmentExample,
} = require('../helpers');

module.exports = {
  '/api/maintenance/internal/all': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'Export all maintenance logs',
      description: 'Used by reporting-service.',
      security: internalSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/maintenance/appointments': {
    ...op('post', {
      tags: ['Maintenance'],
      summary: 'Customer maintenance appointment request',
      description: 'Requires role USER or ADMIN.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['extinguisherId', 'customerId', 'type', 'scheduledDate'],
              properties: {
                extinguisherId: { type: 'string', format: 'uuid' },
                customerId: { type: 'string', format: 'uuid' },
                type: { type: 'string', enum: ['inspection', 'recharge', 'replacement'] },
                scheduledDate: { type: 'string', format: 'date' },
                technicianNotes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: successResponseWithExample('Appointment created', {
          success: true,
          message: 'Maintenance appointment submitted',
          data: {
            record: {
              id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
              extinguisherId: 'f1e2d3c4-b5a6-7890-1234-567890abcdef',
              customerId: 'c1d2e3f4-a5b6-7890-cdef-1234567890ab',
              inspectionId: 'i1n2s3p4-e5c6-7890-abcd-ef1234567890',
              type: 'recharge',
              status: 'pending',
              scheduledDate: '2026-06-15',
            },
          },
          pagination: null,
        }),
        400: errorResponse(400, 'Equipment not inspected yet', 'Maintenance can only be requested for equipment that has been inspected at least once'),
        403: errorResponse(403, 'Not your equipment', 'Extinguisher is not registered to this customer'),
        409: errorResponse(409, 'Duplicate request', 'A pending maintenance request already exists for this extinguisher'),
      },
    }),
  },
  '/api/maintenance/eligible-equipment': {
    ...op('get', {
      tags: ['Maintenance'],
      summary: 'List assigned inspected extinguishers (customer portal)',
      description:
        'Returns extinguishers assigned to the logged-in USER that have at least one completed inspection. ' +
        'Use this to populate the maintenance request form.',
      security: bearerSecurity,
      responses: {
        200: successResponseWithExample('Eligible equipment', eligibleEquipmentExample),
        401: errorResponse(401, 'Unauthorized', 'Authentication required'),
      },
    }),
  },
  '/api/maintenance/extinguisher/{extinguisherId}': {
    ...op('get', {
      tags: ['Maintenance'],
      summary: 'Maintenance history for one extinguisher',
      security: bearerSecurity,
      parameters: [uuidPathParam('extinguisherId', 'Extinguisher UUID')],
      responses: { 200: successResponse },
    }),
  },
  '/api/maintenance': {
    get: {
      tags: ['Maintenance'],
      summary: 'List maintenance records (paginated)',
      security: bearerSecurity,
      parameters: [
        ...paginationParams,
        { name: 'status', in: 'query', schema: { type: 'string' } },
        { name: 'customerId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        { name: 'extinguisherId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['createdAt', 'scheduledDate', 'maintenanceDate'] } },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC'] } },
      ],
      responses: {
        200: successResponseWithExample('Maintenance list', maintenanceListExample),
        401: errorResponse(401, 'Unauthorized', 'Authentication required'),
      },
    },
    post: {
      tags: ['Maintenance'],
      summary: 'Log completed maintenance',
      description: 'Requires role INSPECTOR or ADMIN.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['extinguisherId', 'actionTaken', 'maintenanceDate'],
              properties: {
                extinguisherId: { type: 'string', format: 'uuid' },
                inspectionId: { type: 'string', format: 'uuid' },
                actionTaken: { type: 'string' },
                maintenanceDate: { type: 'string', format: 'date' },
                issuesIdentified: { type: 'string' },
                partsReplaced: { type: 'string' },
                cost: { type: 'number' },
                notes: { type: 'string' },
                status: { type: 'string', enum: ['completed', 'in_progress'] },
                nextMaintenanceDate: { type: 'string', format: 'date' },
                serviceType: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse },
    },
  },
  '/api/maintenance/{id}': {
    ...op('get', {
      tags: ['Maintenance'],
      summary: 'Get maintenance record by id',
      security: bearerSecurity,
      parameters: [uuidPathParam('id', 'Maintenance log UUID')],
      responses: { 200: successResponse, 404: { description: 'Not found' } },
    }),
  },
};
