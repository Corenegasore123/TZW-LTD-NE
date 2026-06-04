/**
 * @file client.js
 * Axios instance targeting the API Gateway (port 5000 / nginx /api).
 *
 * - Access token kept in memory (not localStorage) per security spec
 * - Refresh token in httpOnly cookie (withCredentials)
 * - Automatic silent refresh on 401
 */

import axios from 'axios';

/** Gateway base — Vite dev proxy forwards /api → localhost:5000 */
export const API_BASE = import.meta.env.VITE_API_URL || '/api';

/** In-memory access JWT; cleared on logout or failed refresh */
let accessToken = null;

/** @returns {string|null} */
export function getAccessToken() {
  return accessToken;
}

/**
 * @param {string|null} token
 */
export function setAccessToken(token) {
  accessToken = token;
}

export function clearAccessToken() {
  accessToken = null;
}

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
};

/** Attach Bearer access token when present */
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/verify-login-otp',
  '/auth/register',
  '/auth/verify-account-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh-token',
];

const isPublicAuthRequest = (config) => {
  const path = (config?.url || '').split('?')[0];
  return PUBLIC_AUTH_PATHS.some((p) => path === p || path.endsWith(p));
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retry && !isPublicAuthRequest(original)) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(
          `${API_BASE}/auth/refresh-token`,
          {},
          { withCredentials: true }
        );
        const newToken = data.data?.accessToken;
        if (!newToken) throw new Error('No access token in refresh response');
        setAccessToken(newToken);
        processQueue(null, newToken);
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch (err) {
        processQueue(err, null);
        clearAccessToken();
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
