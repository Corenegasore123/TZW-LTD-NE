/**
 * @file auth.routes.js
 * Express router for /auth/* endpoints (gateway strips /api prefix).
 */

const express = require('express');
const { createRateLimiter } = require('@tzw-ltd/shared');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const authController = require('../controllers/auth.controller');
const {
  registerSchema,
  loginSchema,
  verifyLoginOtpSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} = require('../validators/auth.validation');

const router = express.Router();

/** Stricter limit on credential endpoints — mitigates brute force. */
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts, please try again later',
});

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new customer account
 *     description: |
 *       Creates credentials in auth_db with role forced to USER (public registration).
 *       Provisions profile in user-service and sends welcome email via notification-service.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, firstName, lastName]
 *             properties:
 *               firstName: { type: string, example: Jane }
 *               lastName: { type: string, example: Doe }
 *               email: { type: string, format: email, example: jane@example.com }
 *               password: { type: string, format: password, example: 'Secure1!' }
 *               phone: { type: string, example: '+255700000000' }
 *     responses:
 *       201:
 *         description: User created
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiEnvelope'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AuthUser' }
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       409:
 *         description: Email already registered
 *       500:
 *         description: Server error
 */
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(authController.register)
);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Authenticate with email and password (step 1 of 2)
 *     description: Verifies credentials and emails a 6-digit code. No tokens are issued until /auth/verify-login-otp succeeds.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: corenegasore@gmail.com }
 *               password: { type: string, example: 'Admin@1234' }
 *     responses:
 *       200:
 *         description: Verification code sent (otpRequired true)
 *       401:
 *         description: Invalid credentials
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(authController.login));

/**
 * @openapi
 * /auth/verify-login-otp:
 *   post:
 *     summary: Complete login with the emailed OTP (step 2 of 2)
 *     description: Verifies the 6-digit code and returns access + refresh JWTs; refresh also stored in httpOnly cookie.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code]
 *             properties:
 *               email: { type: string, example: corenegasore@gmail.com }
 *               code: { type: string, example: '123456' }
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Invalid or expired code
 *       500:
 *         description: Server error
 */
router.post(
  '/verify-login-otp',
  authLimiter,
  validate(verifyLoginOtpSchema),
  asyncHandler(authController.verifyLoginOtp)
);

router.post(
  '/verify-account-otp',
  authLimiter,
  validate(verifyLoginOtpSchema),
  asyncHandler(authController.verifyAccountOtp)
);

/**
 * @openapi
 * /auth/refresh-token:
 *   post:
 *     summary: Rotate refresh token and issue new access token
 *     description: Accepts refresh token in body or httpOnly cookie; invalidates old session.
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: New tokens issued
 *       401:
 *         description: Invalid refresh token
 *       500:
 *         description: Server error
 */
router.post(
  '/refresh-token',
  validate(refreshTokenSchema),
  asyncHandler(authController.refreshToken)
);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Revoke refresh session
 *     description: Deletes refresh token row and clears httpOnly cookie.
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Logged out
 *       500:
 *         description: Server error
 */
router.post('/logout', validate(logoutSchema), asyncHandler(authController.logout));

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     summary: Request password reset OTP
 *     description: Always returns 200 to avoid email enumeration.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Request accepted
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(authController.forgotPassword)
);

/**
 * @openapi
 * /auth/reset-password:
 *   post:
 *     summary: Reset password using OTP
 *     description: Verifies 6-digit code, updates password, revokes all refresh tokens.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code, newPassword]
 *             properties:
 *               email: { type: string }
 *               code: { type: string, example: '123456' }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password updated
 *       400:
 *         description: Invalid or expired code
 *       500:
 *         description: Server error
 */
router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordSchema),
  asyncHandler(authController.resetPassword)
);

/**
 * @openapi
 * /auth/change-password:
 *   post:
 *     summary: Change password for authenticated user
 *     description: Requires Bearer JWT or gateway identity headers.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed
 *       400:
 *         description: Wrong current password
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword)
);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     description: Uses Bearer token or gateway x-user-* headers.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile from auth_db
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiEnvelope'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/AuthUser' }
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.get('/me', authenticate, asyncHandler(authController.getMe));

module.exports = router;
