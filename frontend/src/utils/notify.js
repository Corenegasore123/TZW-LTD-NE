import toast from 'react-hot-toast';
import { getApiErrorMessage } from './apiError';

export function showSuccess(message) {
  return toast.success(message);
}

/**
 * @param {unknown} err - axios error or string message
 * @param {string} fallback
 */
export function showError(err, fallback = 'Something went wrong') {
  const message = typeof err === 'string' ? err : getApiErrorMessage(err, fallback);
  return toast.error(message);
}
