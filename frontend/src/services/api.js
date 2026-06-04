/**
 * @file api.js
 * Re-exports the gateway Axios client for backward compatibility.
 * Prefer importing from ../api/* modules for new code.
 */

import api, {
  API_BASE,
  getAccessToken,
  setAccessToken,
  clearAccessToken,
} from '../api/client';

export default api;
export { API_BASE, getAccessToken, setAccessToken, clearAccessToken };

/** @deprecated use clearAccessToken */
export const clearAuthTokens = clearAccessToken;

/** @deprecated refresh token is httpOnly cookie; only access token is stored in memory */
export const setAuthTokens = (access) => {
  setAccessToken(access);
};

/** @deprecated */
export const getRefreshToken = () => null;
