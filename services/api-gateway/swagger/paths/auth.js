/**
 * auth-service routes — gateway mount /api/auth → auth-service /auth/*
 */
const {
  op,
  bearerSecurity,
  publicSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
  successResponseWithExample,
  errorResponse,
  authLoginExample,
  authTokenExample,
} = require('../helpers');

const emailBody = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['email'],
        properties: { email: { type: 'string', format: 'email' } },
      },
    },
  },
};

module.exports = {
  '/api/auth/register': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Register customer account',
      description: 'Public registration. Role is forced to USER. Sends verification OTP by email.',
      security: publicSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password', 'firstName', 'lastName'],
              properties: {
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string', format: 'email' },
                password: { type: 'string', format: 'password' },
                phone: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse, 409: { description: 'Email already registered' } },
    }),
  },
  '/api/auth/login': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Login step 1 — verify credentials',
      description: 'Returns otpRequired when 2FA is enabled. Does not return tokens until OTP is verified.',
      security: publicSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: { type: 'string', format: 'email' },
                password: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: successResponseWithExample('Credentials OK — OTP required', authLoginExample),
        401: errorResponse(401, 'Invalid credentials', 'Invalid email or password'),
      },
    }),
  },
  '/api/auth/verify-login-otp': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Login step 2 — verify OTP and receive tokens',
      security: publicSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'code'],
              properties: {
                email: { type: 'string', format: 'email' },
                code: { type: 'string', example: '123456' },
              },
            },
          },
        },
      },
      responses: {
        200: successResponseWithExample('Tokens issued', authTokenExample),
        400: errorResponse(400, 'Invalid or expired OTP', 'Invalid or expired OTP'),
      },
    }),
  },
  '/api/auth/verify-account-otp': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Verify email after registration',
      security: publicSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'code'],
              properties: {
                email: { type: 'string', format: 'email' },
                code: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/resend-account-verify-otp': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Resend account verification OTP',
      security: publicSecurity,
      requestBody: emailBody,
      responses: { 200: successResponse, 429: { description: 'Cooldown active (90s)' } },
    }),
  },
  '/api/auth/resend-login-otp': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Resend login OTP',
      security: publicSecurity,
      requestBody: emailBody,
      responses: { 200: successResponse, 429: { description: 'Cooldown active (90s)' } },
    }),
  },
  '/api/auth/refresh-token': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Refresh access token',
      description: 'Accepts refresh token in JSON body or httpOnly cookie.',
      security: publicSecurity,
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: { refreshToken: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: successResponse, 401: { description: 'Invalid refresh token' } },
    }),
  },
  '/api/auth/logout': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Logout — revoke refresh session',
      security: bearerSecurity,
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: { refreshToken: { type: 'string' } },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/forgot-password': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Request password reset OTP',
      description: 'Always returns 200 to prevent email enumeration.',
      security: publicSecurity,
      requestBody: emailBody,
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/reset-password': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Reset password with OTP',
      security: publicSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'code', 'newPassword'],
              properties: {
                email: { type: 'string', format: 'email' },
                code: { type: 'string' },
                newPassword: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse, 400: { description: 'Invalid OTP' } },
    }),
  },
  '/api/auth/change-password': {
    ...op('post', {
      tags: ['Auth'],
      summary: 'Change password (authenticated)',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['currentPassword', 'newPassword'],
              properties: {
                currentPassword: { type: 'string' },
                newPassword: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse, 400: { description: 'Wrong current password' } },
    }),
  },
  '/api/auth/me': {
    ...op('get', {
      tags: ['Auth'],
      summary: 'Current authenticated user',
      security: bearerSecurity,
      responses: {
        200: {
          description: 'Auth user record',
          content: {
            'application/json': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/SuccessEnvelope' },
                  { type: 'object', properties: { data: { $ref: '#/components/schemas/AuthUser' } } },
                ],
              },
            },
          },
        },
      },
    }),
  },
  '/api/auth/admin/staff': {
    ...op('post', {
      tags: ['Auth Admin'],
      summary: 'Create staff account (ADMIN or INSPECTOR)',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password', 'firstName', 'lastName', 'role'],
              properties: {
                email: { type: 'string', format: 'email' },
                password: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                role: { type: 'string', enum: ['ADMIN', 'INSPECTOR'] },
                phone: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse },
    }),
  },
  '/api/auth/settings': {
    ...op('get', {
      tags: ['Auth Admin'],
      summary: 'List system settings',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/settings/{key}': {
    ...op('put', {
      tags: ['Auth Admin'],
      summary: 'Update system setting by key',
      description: 'Requires role ADMIN. Example keys: reminder_days.',
      security: bearerSecurity,
      parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { type: 'object', properties: { value: {} } },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/audit-logs': {
    ...op('get', {
      tags: ['Auth Admin'],
      summary: 'Audit trail (email delivery logs)',
      description: 'Requires role ADMIN. Proxies notification-service internal logs.',
      security: bearerSecurity,
      parameters: paginationParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/internal/users/{id}/active': {
    ...op('patch', {
      tags: ['Internal (mesh only)'],
      summary: 'Toggle user active flag',
      description: 'auth-service internal route. Requires x-internal-secret. No Bearer token.',
      security: internalSecurity,
      parameters: [uuidPathParam('id', 'Auth user UUID')],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['isActive'],
              properties: { isActive: { type: 'boolean' } },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/internal/users/{id}/role': {
    ...op('patch', {
      tags: ['Internal (mesh only)'],
      summary: 'Set user role (USER or INSPECTOR)',
      security: internalSecurity,
      parameters: [uuidPathParam('id')],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['role'],
              properties: { role: { type: 'string', enum: ['USER', 'INSPECTOR'] } },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/auth/internal/users/{id}': {
    ...op('delete', {
      tags: ['Internal (mesh only)'],
      summary: 'Delete auth credentials',
      security: internalSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    }),
  },
};
