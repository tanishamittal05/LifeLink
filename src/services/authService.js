/**
 * LifeLink - Authentication Service
 * Manages JWT authentication, session restoration, role switching via genuine
 * backend credentials, and API communication with /api/v1/auth endpoints.
 */

import api, { setAuthToken, getAuthToken, clearTokens } from './api';

const STORAGE_KEY = 'lifelink_auth_user';

/**
 * Detects if the frontend is operating in development or academic presentation demo mode.
 * Production builds (import.meta.env.PROD) can NEVER enable demo persona switching,
 * regardless of VITE_APP_ENV or VITE_ENABLE_DEMO_PERSONAS settings.
 */
export const isDemoMode = () => {
  if (import.meta.env.PROD) {
    return false;
  }
  return import.meta.env.DEV === true;
};

/**
 * Pre-seeded backend demo accounts for instant role evaluation in academic demo mode.
 * In production mode, this returns an empty object to prevent exposing credentials in client bundles.
 */
export const getPersonaCredentials = () => {
  if (import.meta.env.PROD || !isDemoMode()) {
    return {};
  }

  // Privileged Super Admin demo credentials are strictly restricted to local dev mode
  // and will be dead-code eliminated from production bundles by Vite/Rollup
  const superAdminEmail = import.meta.env.DEV
    ? 'superadmin@lifelink.gov.in'
    : (import.meta.env.VITE_DEMO_SUPERADMIN_EMAIL || '');

  const superAdminPassword = import.meta.env.DEV
    ? 'LifeLink@2026!'
    : (import.meta.env.VITE_DEMO_SUPERADMIN_PASSWORD || '');

  const demoPassword = import.meta.env.DEV
    ? 'LifeLink@2026!'
    : (import.meta.env.VITE_DEMO_PASSWORD || '');

  return {
    USER: {
      email: import.meta.env.VITE_DEMO_USER_EMAIL || (import.meta.env.DEV ? 'citizen.rohan@lifelink.org' : ''),
      password: demoPassword,
      label: 'Citizen User (Rohan Verma)',
      role: 'USER',
    },
    HOSPITAL_ADMIN: {
      email: import.meta.env.VITE_DEMO_HOSPITAL_ADMIN_EMAIL || (import.meta.env.DEV ? 'admin.aiims@lifelink.org' : ''),
      password: demoPassword,
      label: 'Hospital Admin (Dr. Sunita Kapoor)',
      role: 'HOSPITAL_ADMIN',
    },
    DOCTOR: {
      email: import.meta.env.VITE_DEMO_DOCTOR_EMAIL || (import.meta.env.DEV ? 'dr.vikram@aiims.edu' : ''),
      password: demoPassword,
      label: 'Doctor (Dr. Vikram Sethi)',
      role: 'DOCTOR',
    },
    AMBULANCE_OPERATOR: {
      email: import.meta.env.VITE_DEMO_AMBULANCE_EMAIL || (import.meta.env.DEV ? 'driver.suraj@lifelink.org' : ''),
      password: demoPassword,
      label: 'Ambulance Operator (Suraj Kumar)',
      role: 'AMBULANCE_OPERATOR',
    },
    ...(superAdminEmail ? {
      SUPER_ADMIN: {
        email: superAdminEmail,
        password: superAdminPassword,
        label: 'Super Admin (Praveen Nambiar, IAS)',
        role: 'SUPER_ADMIN',
      },
    } : {}),
  };
};

export const PERSONA_CREDENTIALS = getPersonaCredentials();

export const authService = {
  /**
   * Authenticate with email & password against POST /api/v1/auth/login
   */
  async login({ email, password, role = null }) {
    // If only role is provided or email/password empty, resolve credentials from PERSONA_CREDENTIALS
    let targetEmail = email;
    let targetPassword = password;

    if ((!targetEmail || !targetPassword) && role) {
      if (!isDemoMode()) {
        throw new Error('Demo persona logins are strictly disabled in production builds.');
      }
      const credentials = getPersonaCredentials();
      if (credentials[role]) {
        targetEmail = credentials[role].email;
        targetPassword = credentials[role].password;
      }
    }

    if (!targetEmail || !targetPassword) {
      throw new Error('Email address and password are required.');
    }

    const response = await api.post('/auth/login', {
      email: targetEmail.trim().toLowerCase(),
      password: targetPassword,
    });

    const payload = response.data?.data || response.data;
    const { user, token } = payload;

    if (!user || !token) {
      throw new Error('Invalid authentication response from server.');
    }

    // Persist verified JWT and user state
    setAuthToken(token);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));

    return { user, token };
  },

  /**
   * Genuine Persona Switcher for Capstone Demonstration
   * Authenticates against the backend using seeded credentials so the server
   * issues an authentic JWT containing the exact role and affiliation.
   * Strictly disabled in production builds.
   */
  async switchPersona(roleKey) {
    if (!isDemoMode()) {
      throw new Error('Demo persona switching is strictly disabled in production builds.');
    }

    const credentials = getPersonaCredentials();
    const creds = credentials[roleKey];
    if (!creds) {
      throw new Error(`Demo persona for role '${roleKey}' is not configured.`);
    }

    return this.login({
      email: creds.email,
      password: creds.password,
    });
  },

  /**
   * Register a new citizen account against POST /api/v1/auth/register
   */
  async register(registrationData) {
    const response = await api.post('/auth/register', {
      email: registrationData.email?.trim().toLowerCase(),
      password: registrationData.password,
      fullName: registrationData.fullName?.trim(),
      phone: registrationData.phone?.trim() || null,
      role: registrationData.role || 'USER',
    });

    const payload = response.data?.data || response.data;
    const { user, token } = payload;

    if (token) {
      setAuthToken(token);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    }

    return {
      user,
      token,
      requiresVerification: registrationData.role && registrationData.role !== 'USER',
    };
  },

  /**
   * Fetch live profile from GET /api/v1/auth/me
   */
  async getProfile() {
    const response = await api.get('/auth/me');
    const user = response.data?.data || response.data;
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    }
    return user;
  },

  /**
   * Logout session, revoke server token, and purge local credentials
   */
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network or token expiration errors on logout to guarantee clean local state
    } finally {
      clearTokens();
      localStorage.removeItem(STORAGE_KEY);
    }
    return { success: true };
  },

  /**
   * Update medical / personal profile via PUT /api/v1/auth/profile
   */
  async updateProfile(updatedData) {
    const response = await api.put('/auth/profile', updatedData);
    const updatedUser = response.data?.data || response.data;
    if (updatedUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
    }
    return updatedUser;
  },

  /**
   * Request password reset via POST /api/v1/auth/forgot-password
   */
  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', {
      email: email?.trim().toLowerCase(),
    });
    return response.data?.data || response.data;
  },

  /**
   * Get cached user from localStorage
   */
  getCurrentUser() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  /**
   * Check if an authentication token exists in storage
   */
  hasAuthToken() {
    return Boolean(getAuthToken());
  },
};

