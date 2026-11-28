/**
 * LifeLink - Reusable API Call Management Hook
 * Manages asynchronous request execution, loading states, error handling,
 * and component unmount safety.
 */

import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * useApi hook
 * @param {Function} apiFunc - Async function that makes the API request
 * @param {Object} options - Configuration options:
 *   - immediate: Boolean (whether to run on mount)
 *   - initialData: Any (fallback initial state)
 *   - onSuccess: Function(data)
 *   - onError: Function(error)
 * @returns {Object} { data, loading, error, execute, reset, setData }
 */
export const useApi = (apiFunc, options = {}) => {
  const { immediate = false, initialData = null, onSuccess, onError } = options;

  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const isMountedRef = useRef(true);
  const apiFuncRef = useRef(apiFunc);
  apiFuncRef.current = apiFunc;

  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);

      try {
        const response = await apiFuncRef.current(...args);
        // Normalize response whether caller returns Axios response or direct payload
        const result = response && response.data !== undefined ? response.data : response;

        if (isMountedRef.current) {
          setData(result);
          setLoading(false);
        }

        if (onSuccessRef.current) {
          onSuccessRef.current(result);
        }

        return result;
      } catch (err) {
        if (isMountedRef.current) {
          setError(err);
          setLoading(false);
        }

        if (onErrorRef.current) {
          onErrorRef.current(err);
        }

        throw err;
      }
    },
    []
  );

  const reset = useCallback(() => {
    if (isMountedRef.current) {
      setData(initialData);
      setLoading(false);
      setError(null);
    }
  }, [initialData]);

  useEffect(() => {
    if (immediate) {
      execute().catch(() => {});
    }
  }, [immediate, execute]);

  return {
    data,
    loading,
    error,
    execute,
    reset,
    setData,
  };
};

export default useApi;
