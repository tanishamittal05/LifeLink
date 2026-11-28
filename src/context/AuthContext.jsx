import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { clearTokens } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authenticated session on initial mount via GET /api/v1/auth/me
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      if (!authService.hasAuthToken()) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const liveUser = await authService.getProfile();
        if (isMounted) {
          if (liveUser && (liveUser.status === 'SUSPENDED' || liveUser.status === 'DEACTIVATED')) {
            clearTokens();
            setUser(null);
          } else {
            setUser(liveUser);
          }
        }
      } catch (err) {
        // If token is expired, revoked, invalid, or server verification fails on network error,
        // clear local state to prevent unverified localStorage tampering or unauthorized UI bypass.
        if (err.isUnauthorized || err.status === 401 || err.status === 403 || err.status === 404) {
          clearTokens();
        }
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    // Listen for unauthorized 401 events dispatched by API interceptors
    const handleUnauthorized = () => {
      clearTokens();
      setUser(null);
    };

    window.addEventListener('lifelink:unauthorized', handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('lifelink:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (credentials) => {
    const { user: loggedInUser } = await authService.login(credentials);
    if (loggedInUser && (loggedInUser.status === 'SUSPENDED' || loggedInUser.status === 'DEACTIVATED')) {
      await authService.logout();
      setUser(null);
      throw new Error('This account has been suspended or deactivated. Please contact support.');
    }
    setUser(loggedInUser);
    return loggedInUser;
  };

  const switchPersona = async (roleKey) => {
    const { user: switchedUser } = await authService.switchPersona(roleKey);
    setUser(switchedUser);
    return switchedUser;
  };

  const register = async (registrationData) => {
    const res = await authService.register(registrationData);
    if (res.token && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const updateProfile = async (updatedData) => {
    const updated = await authService.updateProfile(updatedData);
    setUser(updated);
    return updated;
  };

  const forgotPassword = async (email) => {
    return await authService.forgotPassword(email);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'GUEST',
        isAuthenticated: Boolean(user && user.role),
        loading,
        login,
        switchPersona,
        register,
        logout,
        updateProfile,
        forgotPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

