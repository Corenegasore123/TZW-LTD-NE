const fs = require('fs');
const p = '/app/services/auth-service/routes/auth.routes.js';
let s = fs.readFileSync(p, 'utf8');
const ins = `router.post(
  '/verify-account-otp',
  authLimiter,
  validate(verifyLoginOtpSchema),
  asyncHandler(authController.verifyAccountOtp)
);

`;
if (s.includes('verify-account-otp')) {
  console.log('already patched');
  process.exit(0);
}
const re = /asyncHandler\(authController\.verifyLoginOtp\)\s*\)\s*;\s*\n\s*\/\*\*/;
if (!re.test(s)) {
  console.error('anchor not found');
  process.exit(1);
}
s = s.replace(re, (m) => `asyncHandler(authController.verifyLoginOtp)\n);\n\n${ins}/**`);
fs.writeFileSync(p, s);
console.log('patched ok');
