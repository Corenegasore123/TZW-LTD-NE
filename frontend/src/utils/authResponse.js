/**
 * Normalizes auth API envelopes from axios (`{ success, message, data }`).
 */
function isAuthPayload(node) {
  if (!node || typeof node !== 'object') return false;
  return (
    'otpRequired' in node ||
    'accountVerifyRequired' in node ||
    'isVerified' in node ||
    'accessToken' in node ||
    'user' in node ||
    ('email' in node && 'emailSent' in node) ||
    ('id' in node && 'email' in node && 'role' in node)
  );
}

function isAuthEnvelope(node) {
  if (!node || typeof node !== 'object') return false;
  return 'success' in node || ('message' in node && 'data' in node);
}

export function unwrapAuthPayload(body) {
  if (!body || typeof body !== 'object') return {};

  let node = body;
  for (let depth = 0; depth < 4; depth += 1) {
    if (isAuthPayload(node)) return node;

    const inner = node.data;
    if (!inner || typeof inner !== 'object') break;

    if (isAuthPayload(inner)) return inner;
    if (isAuthEnvelope(inner) || isAuthEnvelope(node)) {
      node = inner;
      continue;
    }
    break;
  }

  return isAuthPayload(node) ? node : {};
}

/** @param {*} value */
export function isEmailNotVerified(value) {
  return value === false || value === 0 || value === 'false';
}

export function parseLoginStep(body) {
  const payload = unwrapAuthPayload(body);
  const message = String(body?.message || '');

  const accountVerifyRequired =
    payload.accountVerifyRequired === true ||
    isEmailNotVerified(payload.isVerified) ||
    /verify your email/i.test(message);

  const otpRequired = !accountVerifyRequired && payload.otpRequired === true;

  return { payload, accountVerifyRequired, otpRequired };
}

export function isAccountVerifyLoginResponse(body) {
  return parseLoginStep(body).accountVerifyRequired;
}

export function isLoginOtpRequiredResponse(body) {
  return parseLoginStep(body).otpRequired;
}

export function getAccessTokenFromAuthBody(body) {
  const payload = unwrapAuthPayload(body);
  return payload.accessToken || null;
}
