/**
 * extinguisher-service routes — gateway mount /api/extinguishers
 */
const {
  op,
  bearerSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
} = require('../helpers');

const listQueryParams = [
  ...paginationParams,
  { name: 'search', in: 'query', schema: { type: 'string' } },
  { name: 'status', in: 'query', schema: { type: 'string' } },
  { name: 'type', in: 'query', schema: { type: 'string' } },
  { name: 'assigned', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
  { name: 'catalog', in: 'query', schema: { type: 'boolean' }, description: 'USER: full admin catalog' },
  { name: 'customerId', in: 'query', schema: { type: 'string', format: 'uuid' } },
  { name: 'inventoryOnly', in: 'query', schema: { type: 'boolean' } },
  { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['createdAt', 'expiryDate'] } },
  { name: 'order', in: 'query', schema: { type: 'string', enum: ['ASC', 'DESC', 'asc', 'desc'] } },
];

const extinguisherBody = {
  type: 'object',
  required: ['serialNumber', 'type', 'expiryDate'],
  properties: {
    serialNumber: { type: 'string' },
    productCode: { type: 'string' },
    location: { type: 'string' },
    building: { type: 'string' },
    floor: { type: 'string' },
    type: { type: 'string' },
    size: { type: 'string' },
    capacity: { type: 'string' },
    manufacturerName: { type: 'string' },
    installationDate: { type: 'string', format: 'date' },
    expiryDate: { type: 'string', format: 'date' },
    notes: { type: 'string' },
    stockQty: { type: 'integer' },
    price: { type: 'number' },
    isInventory: { type: 'boolean' },
    customerId: { type: 'string', format: 'uuid', nullable: true },
    status: { type: 'string' },
  },
};

module.exports = {
  '/api/extinguishers/internal/all': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'Export all extinguishers',
      description: 'Used by reporting-service.',
      security: internalSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/extinguishers/expired': {
    ...op('get', {
      tags: ['Extinguishers'],
      summary: 'List expired extinguishers',
      security: bearerSecurity,
      parameters: listQueryParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/extinguishers/expiring-soon': {
    ...op('get', {
      tags: ['Extinguishers'],
      summary: 'List extinguishers expiring within 30 days',
      security: bearerSecurity,
      parameters: listQueryParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/extinguishers': {
    get: {
      tags: ['Extinguishers'],
      summary: 'List extinguishers (paginated)',
      description: 'USER sees assigned units only unless catalog=true. ADMIN sees full inventory.',
      security: bearerSecurity,
      parameters: listQueryParams,
      responses: { 200: successResponse },
    },
    post: {
      tags: ['Extinguishers'],
      summary: 'Create extinguisher',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: { 'application/json': { schema: extinguisherBody } },
      },
      responses: { 201: successResponse, 409: { description: 'Serial number exists' } },
    },
  },
  '/api/extinguishers/{id}/assign-customer': {
    ...op('post', {
      tags: ['Extinguishers'],
      summary: 'Assign extinguisher to end-user',
      description: 'Requires role ADMIN. Pass customerId null to unassign.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id', 'Extinguisher UUID')],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['customerId'],
              properties: { customerId: { type: 'string', format: 'uuid', nullable: true } },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/extinguishers/{id}/compliance': {
    ...op('put', {
      tags: ['Internal (mesh only)'],
      summary: 'Sync compliance after inspection',
      description: 'Called by inspection-service after field visit completion.',
      security: internalSecurity,
      parameters: [uuidPathParam('id')],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['lastInspectionDate', 'status'],
              properties: {
                lastInspectionDate: { type: 'string', format: 'date' },
                nextInspectionDate: { type: 'string', format: 'date' },
                status: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/extinguishers/{id}': {
    get: {
      tags: ['Extinguishers'],
      summary: 'Get extinguisher by id',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse, 404: { description: 'Not found' } },
    },
    put: {
      tags: ['Extinguishers'],
      summary: 'Update extinguisher',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      requestBody: {
        content: { 'application/json': { schema: { ...extinguisherBody, required: undefined } } },
      },
      responses: { 200: successResponse },
    },
    delete: {
      tags: ['Extinguishers'],
      summary: 'Soft-delete extinguisher',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    },
  },
};
