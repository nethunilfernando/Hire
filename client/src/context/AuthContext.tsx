import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../services/api';
import { refreshSession, setSession, subscribeSession, type Session } from '../services/http';
import type { Me } from '../types';

interface AuthState {
  user: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Me>;
  register: (name: string, email: string, password: string) => Promise<Me>;
  logout: () => Promise<void>;
  setUser: (user: Me) => void;
  applySession: (session: Session) => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    subscribeSession((session) => setUser(session?.user ?? null));
    // Restore the session from the refresh cookie on page load.
    refreshSession().finally(() => setLoading(false));
  }, []);

  const applySession = useCallback((session: Session) => setSession(session), []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await authApi.login({ email, password });
    setSession(session);
    return session.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const session = await authApi.register({ name, email, password });
    setSession(session);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser, applySession }),
    [user, loading, login, register, logout, applySession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
