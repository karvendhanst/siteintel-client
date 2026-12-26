import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../services/authApi';
import { disconnectAnalyticsSocket } from '../../services/analyticsSocket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const initialSession = useRef(null);

  useEffect(() => {
    let active = true;
    initialSession.current ??= authApi.me();
    initialSession.current
      .then((res) => {
        if (active) setUser(res?.data?.user || null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    setUser(res?.data?.user || null);
    queryClient.clear();
    return res;
  }, [queryClient]);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    setUser(res?.data?.user || null);
    queryClient.clear();
    return res;
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      disconnectAnalyticsSocket();
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (optional = false) => {
  const ctx = useContext(AuthContext);
  if (!ctx && optional) return {};
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
