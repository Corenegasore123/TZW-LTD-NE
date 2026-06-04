/**
 * Shared OpenAPI building blocks for the unified gateway spec.
 */

/** Standard pagination query parameters. */
const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
];

/** UUID path parameter. */
function uuidPathParam(name = 'id', description = 'Resource UUID') {
  return {
    name,
    in: 'path',
    required: true,
    description,
    schema: { type: 'string', format: 'uuid' },
  };
}

/** Bearer JWT — required for most client-facing routes. */
const bearerSecurity = [{ bearerAuth: [] }];

/** No auth (public routes). */
const publicSecurity = [];

/** Internal mesh calls (x-internal-secret, no Bearer). */
const internalSecurity = [{ internalSecret: [] }];

/** Common JSON success response referencing SuccessEnvelope. */
const successResponse = {
  description: 'Success',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/SuccessEnvelope' },
    },
  },
};

/**
 * Success response with a concrete JSON example (Swagger UI "Example Value").
 * @param {string} description
 * @param {object} example - Full envelope { success, message, data, pagination? }
 */
function successResponseWithExample(description, example) {
  return {
    description,
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/SuccessEnvelope' },
        examples: {
          default: { value: example },
        },
      },
    },
  };
}

const errorResponse = (status, description, exampleMessage) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorEnvelope' },
      examples: {
        default: {
          value: {
            success: false,
            message: exampleMessage || description,
            data: null,
            pagination: null,
          },
        },
      },
    },
  },
});

const maintenanceListExample = {
  success: true,
  message: 'Maintenance records retrieved',
  data: {
    records: [
      {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        extinguisherId: 'f1e2d3c4-b5a6-7890-1234-567890abcdef',
        customerId: 'c1d2e3f4-a5b6-7890-cdef-1234567890ab',
        inspectionId: 'i1n2s3p4-e5c6-7890-abcd-ef1234567890',
        type: 'recharge',
        serviceType: 'recharge',
        status: 'pending',
        scheduledDate: '2026-06-15',
        notes: 'Low pressure noted during inspection',
        serialNumber: 'TZW-2024-001',
        location: 'Building A — Floor 2',
      },
    ],
  },
  pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
};

const eligibleEquipmentExample = {
  success: true,
  message: 'Eligible equipment for maintenance',
  data: {
    equipment: [
      {
        id: 'f1e2d3c4-b5a6-7890-1234-567890abcdef',
        serialNumber: 'TZW-2024-001',
        location: 'Building A — Floor 2',
        type: 'co2',
        status: 'maintenance',
        latestInspection: {
          id: 'i1n2s3p4-e5c6-7890-abcd-ef1234567890',
          result: 'needs_maintenance',
          completedDate: '2026-05-20',
          status: 'completed',
        },
        canRequestMaintenance: true,
        pendingMaintenance: null,
      },
    ],
  },
  pagination: null,
};

const authLoginExample = {
  success: true,
  message: 'OTP sent to your email',
  data: { otpRequired: true, email: 'user@example.com' },
  pagination: null,
};

const authTokenExample = {
  success: true,
  message: 'Login successful',
  data: {
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    user: {
      id: 'c1d2e3f4-a5b6-7890-cdef-1234567890ab',
      email: 'user@example.com',
      firstName: 'Jane',
      lastName: 'Doe',
      role: 'USER',
    },
  },
  pagination: null,
};

/** Shorthand for a single-method path item. */
function op(method, config) {
  return { [method]: config };
}

/** Merge multiple path objects into one map. */
function mergePaths(...objects) {
  return Object.assign({}, ...objects);
}

module.exports = {
  paginationParams,
  uuidPathParam,
  bearerSecurity,
  publicSecurity,
  internalSecurity,
  successResponse,
  successResponseWithExample,
  errorResponse,
  maintenanceListExample,
  eligibleEquipmentExample,
  authLoginExample,
  authTokenExample,
  op,
  mergePaths,
};
