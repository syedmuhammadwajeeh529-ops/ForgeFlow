import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '@/api/base44Client';
import { getCurrentUser, logoutSession, redirectToLogin } from '@/api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [appPublicSettings] = useState({ authentication: 'email-password' });

  const checkAppState = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setIsLoadingAuth(false);
      return;
    }

    setIsLoadingAuth(true);
    try {
      const current = await getCurrentUser();
      setUser(current);
      setAuthError(null);
    } catch (error) {
      setToken(null);
      setUser(null);
      if (error.status !== 401) {
        setAuthError({ type: 'unknown', message: error.message });
      }
    } finally {
      setIsLoadingAuth(false);
    }
  };

  useEffect(() => {
    checkAppState();
  }, []);

  const login = async (credentials) => {
    const result = await apiRequest('/auth/login', { method: 'POST', body: credentials });
    setToken(result.token);
    setUser(result.user);
    setAuthError(null);
    return result.user;
  };

  const register = async (details) => {
    const result = await apiRequest('/auth/register', { method: 'POST', body: details });
    setToken(result.token);
    setUser(result.user);
    setAuthError(null);
    return result.user;
  };

  const logout = async () => {
    try {
      await logoutSession();
    } catch {
      // Clear the local session even if the API is unavailable.
    } finally {
      setToken(null);
      setUser(null);
      window.location.assign('/login');
    }
  };

  const navigateToLogin = () => redirectToLogin();

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoadingAuth,
        isLoadingPublicSettings: false,
        authError,
        appPublicSettings,
        logout,
        navigateToLogin,
        checkAppState,
        login,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within an AuthProvider');
  return value;
}
