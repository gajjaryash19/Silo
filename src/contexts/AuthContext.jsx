import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrfToken } from '@/services/apiClient';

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

  const register = useCallback(async (fullName, email, password, phoneNumber = '') => {
    const data = await api.post('/api/auth/register.php', {
      full_name: fullName,
      email,
      password,
      phone_number: phoneNumber,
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

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.is_admin || user.role_key === 'admin') return true;
      return Array.isArray(user.permissions) && user.permissions.includes(permission);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      roleKey: user?.role_key || (user ? 'customer' : 'guest'),
      roleName: user?.role_name || (user ? 'Customer' : 'Guest'),
      permissions: Array.isArray(user?.permissions) ? user.permissions : [],
      isAdmin: Boolean(user?.is_admin || user?.role_key === 'admin'),
      isStaff: Boolean(
        user?.is_staff ||
          user?.is_admin ||
          user?.role_key === 'admin' ||
          (Array.isArray(user?.permissions) && user.permissions.includes('admin.access'))
      ),
      hasPermission,
      cartCount,
      setCartCount,
      loading,
      login,
      register,
      logout,
      refreshSession,
      setUser,
    }),
    [user, hasPermission, cartCount, loading, login, register, logout, refreshSession]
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
