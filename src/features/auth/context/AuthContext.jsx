import { createContext, useCallback, useEffect, useState } from 'react';
import { api, setAccessToken } from '../../../config/api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await api.post('/auth/refresh');
        const data = r.data.data;
        if (!cancelled) {
          setUser(data.user);
          setAccessToken(data.accessToken);
        }
      } catch (e) {
        // not logged in — expected
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    const data = r.data.data;
    setUser(data.user);
    setAccessToken(data.accessToken);
    return data.user;
  }, []);

  const setSession = useCallback((nextUser, accessToken) => {
    setUser(nextUser);
    if (accessToken) setAccessToken(accessToken);
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch (e) {}
    setUser(null);
    setAccessToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setSession, isAdmin: !!(user && user.role === 'admin'), isCustomer: !!(user && user.role === 'customer') }}>
      {children}
    </AuthContext.Provider>
  );
}
