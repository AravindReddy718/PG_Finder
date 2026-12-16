import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { authApi } from '../modules/auth/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await authApi.getMe();
      setUser(response?.data?.user || null);
      return response?.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  // Clear local session state if an authenticated API call returns 401.
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const requestUrl = error?.config?.url || '';
        const isAuthEndpoint =
          requestUrl.includes('/auth/login') ||
          requestUrl.includes('/auth/register') ||
          requestUrl.includes('/auth/google') ||
          requestUrl.includes('/auth/me');

        if (error?.response?.status === 401 && !isAuthEndpoint) {
          setUser(null);
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptorId);
    };
  }, []);

  const register = useCallback(async (payload) => {
    const response = await authApi.register(payload);
    const authenticatedUser = response?.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const login = useCallback(async (payload) => {
    const response = await authApi.login(payload);
    const authenticatedUser = response?.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const googleLogin = useCallback(async (credential, role) => {
    const response = await authApi.googleAuth(credential, role);
    const authenticatedUser = response?.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      register,
      login,
      googleLogin,
      logout,
      refreshUser: fetchCurrentUser,
    }),
    [user, loading, register, login, googleLogin, logout, fetchCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
