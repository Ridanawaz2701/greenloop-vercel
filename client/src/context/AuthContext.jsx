import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { endpoints, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);   // true until we know whether a session cookie is valid

  useEffect(() => {
    const ac = new AbortController();
    endpoints.me(ac.signal)
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))               // 401 just means "not logged in"
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    setUnauthorizedHandler(() => setUser(null));
    return () => ac.abort();
  }, []);

  const login = useCallback(async (creds) => { const r = await endpoints.login(creds); setUser(r.user); return r.user; }, []);
  const register = useCallback(async (data) => { const r = await endpoints.register(data); setUser(r.user); return r.user; }, []);
  const logout = useCallback(async () => { try { await endpoints.logout(); } finally { setUser(null); } }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, isCoordinator: user?.role === 'coordinator' }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
