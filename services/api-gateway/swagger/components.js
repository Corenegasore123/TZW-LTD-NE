/**
 * Reusable OpenAPI components — schemas, security schemes, and parameters.
 */

const components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'Access token from POST /api/auth/verify-login-otp or POST /api/auth/refresh-token. ' +
        'The gateway validates the JWT and forwards x-user-id, x-user-role, x-user-email to microservices.',
    },
    internalSecret: {
      type: 'apiKey',
      in: 'header',
      name: 'x-internal-secret',
      description:
        'Service-to-service only (Docker private network). Must NOT include Authorization header. ' +
        'Used by reporting-service, auth-service, inspection-service mesh calls.',
    },
  },
  schemas: {
    SuccessEnvelope: {
      type: 'object',
      required: ['success', 'message'],
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Operation successful' },
        data: { type: 'object', nullable: true, additionalProperties: true },
        pagination: {
          type: 'object',
          nullable: true,
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
      },
    },
    ErrorEnvelope: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string' },
        data: { type: 'object', nullable: true },
        pagination: { type: 'object', nullable: true },
      },
    },
    AuthUser: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
        phone: { type: 'string', nullable: true },
        isActive: { type: 'boolean' },
        isVerified: { type: 'boolean' },
      },
    },
    UserProfile: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        fullName: { type: 'string' },
        phone: { type: 'string', nullable: true },
        role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
        isActive: { type: 'boolean' },
      },
    },
    Extinguisher: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        serialNumber: { type: 'string' },
        productCode: { type: 'string', nullable: true },
        location: { type: 'string' },
        building: { type: 'string', nullable: true },
        floor: { type: 'string', nullable: true },
        type: { type: 'string' },
        size: { type: 'string', nullable: true },
        capacity: { type: 'string', nullable: true },
        manufacturerName: { type: 'string', nullable: true },
        installationDate: { type: 'string', format: 'date', nullable: true },
        lastInspectionDate: { type: 'string', format: 'date', nullable: true },
        nextInspectionDate: { type: 'string', format: 'date', nullable: true },
        expiryDate: { type: 'string', format: 'date' },
        status: { type: 'string' },
        stockQty: { type: 'integer' },
        price: { type: 'number', nullable: true },
        isInventory: { type: 'boolean' },
        customerId: { type: 'string', format: 'uuid', nullable: true },
      },
    },
    Inspection: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        extinguisherId: { type: 'string', format: 'uuid' },
        inspectorId: { type: 'string', format: 'uuid' },
        scheduledDate: { type: 'string', format: 'date' },
        scheduledTime: { type: 'string', nullable: true },
        completedDate: { type: 'string', format: 'date', nullable: true },
        status: { type: 'string' },
        result: { type: 'string', nullable: true },
        findings: { type: 'string', nullable: true },
        recommendations: { type: 'string', nullable: true },
        nextInspectionDate: { type: 'string', format: 'date', nullable: true },
      },
    },
    MaintenanceLog: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        extinguisherId: { type: 'string', format: 'uuid' },
        inspectionId: { type: 'string', format: 'uuid', nullable: true },
        technicianId: { type: 'string', format: 'uuid', nullable: true },
        customerId: { type: 'string', format: 'uuid', nullable: true },
        serviceType: { type: 'string' },
        actionTaken: { type: 'string', nullable: true },
        maintenanceDate: { type: 'string', format: 'date', nullable: true },
        scheduledDate: { type: 'string', format: 'date', nullable: true },
        status: { type: 'string' },
        cost: { type: 'number', nullable: true },
      },
    },
    NotificationLog: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        recipientEmail: { type: 'string' },
        templateName: { type: 'string' },
        subject: { type: 'string' },
        status: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        isRead: { type: 'boolean' },
      },
    },
  },
  parameters: {
    PageParam: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
    LimitParam: { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
    IdParam: {
      name: 'id',
      in: 'path',
      required: true,
      schema: { type: 'string', format: 'uuid' },
    },
  },
};

module.exports = { components };
