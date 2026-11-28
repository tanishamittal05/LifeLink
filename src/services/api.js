/**
 * LifeLink - Central Axios Client & HTTP Configuration
 * Provides centralized API communication with token management,
 * anti-CSRF headers, and standardized error normalization.
 */

import axios from 'axios';

const TOKEN_KEY = 'lifelink_token';
const GUEST_TOKEN_KEY = 'lifelink_guest_token';

// Central API instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    // Defense-in-depth header; validated by backend CSRF middleware for cookie mutations.
    // Note: Primary CSRF defense for authenticated operations is Authorization: Bearer tokens and CORS.
    'X-Requested-With': 'XMLHttpRequest',
  },
});

/**
 * Token management helper utilities
 */
export const getAuthToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const setAuthToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (err) {
    console.warn('[LifeLink API] Failed to persist auth token:', err);
  }
};

/**
 * Guest emergency access tokens are session-scoped by default to prevent
 * cross-session persistence and accidental leakage.
 */
export const getGuestAccessToken = () => {
  try {
    return sessionStorage.getItem(GUEST_TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const setGuestAccessToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(GUEST_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(GUEST_TOKEN_KEY);
    }
  } catch (err) {
    console.warn('[LifeLink API] Failed to update guest token:', err);
  }
};

export const clearGuestAccessToken = () => {
  try {
    sessionStorage.removeItem(GUEST_TOKEN_KEY);
    localStorage.removeItem(GUEST_TOKEN_KEY);
  } catch (err) {
    console.warn('[LifeLink API] Failed to clear guest token:', err);
  }
};

export const clearTokens = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(GUEST_TOKEN_KEY);
    localStorage.removeItem(GUEST_TOKEN_KEY);
  } catch (err) {
    console.warn('[LifeLink API] Failed to clear tokens:', err);
  }
};

/**
 * Request Interceptor
 * Injects authenticated JWT Bearer token globally and guest emergency token
 * strictly to authorized emergency endpoints.
 */
api.interceptors.request.use(
  (config) => {
    // 1. Attach JWT Authorization header if available
    const authToken = getAuthToken();
    if (authToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }

    // 2. Attach guest access token ONLY to emergency API requests requiring guest authorization
    const isEmergencyRequest =
      config.url &&
      (config.url.startsWith('/emergencies') ||
        config.url.startsWith('emergencies') ||
        config.url.includes('/api/v1/emergencies'));

    if (isEmergencyRequest) {
      const guestToken = getGuestAccessToken();
      if (guestToken && !config.headers['x-guest-access-token']) {
        config.headers['x-guest-access-token'] = guestToken;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor
 * Normalizes backend responses and formats errors consistently
 */
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const status = error.response?.status || (error.request ? 0 : 500);
    const data = error.response?.data || null;

    // Extract human-readable message from backend response structure
    const message =
      data?.message ||
      data?.error?.message ||
      error.message ||
      'An unexpected communication error occurred. Please try again.';

    const code =
      data?.code ||
      data?.error?.code ||
      (status === 0 ? 'NETWORK_ERROR' : `HTTP_${status}`);

    const normalizedError = {
      message,
      code,
      status,
      data,
      isNetworkError: status === 0,
      isUnauthorized: status === 401,
      isForbidden: status === 403,
      isNotFound: status === 404,
      originalError: error,
    };

    // If session invalidated/revoked (401), dispatch notification event for application handlers
    if (status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('lifelink:unauthorized', {
          detail: { message, code },
        })
      );
    }

    return Promise.reject(normalizedError);
  }
);

export default api;
