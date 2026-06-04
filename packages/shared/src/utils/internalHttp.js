/**
 * @file internalHttp.js
 * Axios-based HTTP client for service-to-service calls inside the FEMS cluster.
 *
 * Use for gateway → service or service → service communication on internal hostnames
 * (e.g. `http://auth-service:3001`). Forwards gateway identity headers when provided.
 */

const axios = require('axios');

/**
 * Builds an Axios instance with base URL, timeouts, and request/response logging.
 *
 * @param {object} config
 * @param {string} config.baseURL - Root URL of the target microservice
 * @param {string} [config.serviceName='internal-http'] - Label for log correlation
 * @param {import('winston').Logger} [config.logger] - Winston logger from createLogger()
 * @param {number} [config.timeout=10000] - Request timeout in milliseconds
 * @param {object} [config.defaultHeaders] - Headers sent on every request
 * @returns {import('axios').AxiosInstance}
 */
function createInternalHttpClient(config) {
  if (!config?.baseURL) {
    throw new Error('createInternalHttpClient requires config.baseURL');
  }

  const serviceName = config.serviceName ?? 'internal-http';
  const logger = config.logger;
  const timeout = config.timeout ?? 10000;

  const client = axios.create({
    baseURL: config.baseURL,
    timeout,
    headers: {
      'Content-Type': 'application/json',
      ...config.defaultHeaders,
    },
    validateStatus: (status) => status >= 200 && status < 300,
  });

  /**
   * Request interceptor: log outbound calls and optionally attach user context headers.
   */
  client.interceptors.request.use(
    (reqConfig) => {
      if (logger?.debug) {
        logger.debug('Internal HTTP request', {
          service: serviceName,
          method: reqConfig.method?.toUpperCase(),
          url: `${reqConfig.baseURL || ''}${reqConfig.url || ''}`,
        });
      }
      return reqConfig;
    },
    (error) => {
      if (logger?.error) {
        logger.error('Internal HTTP request setup failed', {
          service: serviceName,
          message: error.message,
        });
      }
      return Promise.reject(error);
    }
  );

  /**
   * Response interceptor: log failures with status and response body snippet.
   */
  client.interceptors.response.use(
    (response) => {
      if (logger?.debug) {
        logger.debug('Internal HTTP response', {
          service: serviceName,
          status: response.status,
          url: response.config?.url,
        });
      }
      return response;
    },
    (error) => {
      const status = error.response?.status;
      const data = error.response?.data;
      if (logger?.error) {
        logger.error('Internal HTTP response error', {
          service: serviceName,
          status,
          message: error.message,
          data: typeof data === 'object' ? data?.message || data : data,
          url: error.config?.url,
        });
      }
      return Promise.reject(error);
    }
  );

  return client;
}

/**
 * Copies gateway user headers onto an Axios request config for downstream propagation.
 *
 * @param {import('axios').AxiosRequestConfig} reqConfig - Axios config object to mutate
 * @param {{ id: string, role: string, email?: string|null }} user - From req.user after gatewayAuth
 * @returns {import('axios').AxiosRequestConfig}
 */
function withUserHeaders(reqConfig, user) {
  if (!user?.id || !user?.role) {
    return reqConfig;
  }

  reqConfig.headers = reqConfig.headers || {};
  reqConfig.headers['x-user-id'] = user.id;
  reqConfig.headers['x-user-role'] = user.role;
  if (user.email) {
    reqConfig.headers['x-user-email'] = user.email;
  }

  return reqConfig;
}

module.exports = {
  createInternalHttpClient,
  withUserHeaders,
};
