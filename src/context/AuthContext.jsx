import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrfToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/me.php');
      if (data.csrf_token) setCsrfToken(data.csrf_token);
      setUser(data.authenticated ? data.user : null);
      setCartCount(Number(data.cart_count) || 0);
    } catch {
      setUser(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email, password, rememberMe = false) => {
    const data = await api.post('/api/auth/login.php', {
      email,
      password,
      remember_me: rememberMe,
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    setUser(data.user);
    setCartCount(Number(data.cart_count) || 0);
    return data;
  }, []);

  const register = useCallback(async (fullName, email, password) => {
    const data = await api.post('/api/auth/register.php', {
      full_name: fullName,
      email,
      password,
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    setUser(data.user);
    setCartCount(0);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout.php', {});
    } finally {
      setUser(null);
      setCartCount(0);
      await refreshSession();
    }
  }, [refreshSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user?.is_admin),
      cartCount,
      setCartCount,
      loading,
      login,
      register,
      logout,
      refreshSession,
      setUser,
    }),
    [user, cartCount, loading, login, register, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
