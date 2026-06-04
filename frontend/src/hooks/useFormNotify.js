import { useState, useCallback } from 'react';
import { showSuccess, showError } from '../utils/notify';
import { getApiErrorMessage } from '../utils/apiError';

/**
 * Inline dashboard alert + toast for form actions.
 */
export function useFormNotify() {
  const [alert, setAlert] = useState(null);

  const clearAlert = useCallback(() => setAlert(null), []);

  const notifySuccess = useCallback((message) => {
    setAlert({ variant: 'success', message });
    showSuccess(message);
  }, []);

  const notifyError = useCallback((err, fallback = 'Something went wrong') => {
    const message = typeof err === 'string' ? err : getApiErrorMessage(err, fallback);
    setAlert({ variant: 'error', message });
    showError(message);
  }, []);

  return { alert, clearAlert, notifySuccess, notifyError };
}
