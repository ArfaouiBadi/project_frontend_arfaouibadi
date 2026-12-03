import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as api from '../api';
import type { AuthSession, User } from '../types';

const TOKEN_KEY = 'token';

interface AuthContextValue {
  user: User | null;
  // False until a stored session has been checked, so guarded pages don't redirect too early
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return setReady(true);
    api.setAuthToken(token);
    api
      .getMe()
      .then(setUser)
      .catch(() => forget()) // expired or revoked: continue as a guest
      .finally(() => setReady(true));
  }, []);

  function start({ token, user }: AuthSession) {
    localStorage.setItem(TOKEN_KEY, token);
    api.setAuthToken(token);
    setUser(user);
    return user;
  }

  function forget() {
    localStorage.removeItem(TOKEN_KEY);
    api.setAuthToken(null);
    setUser(null);
  }

  const value: AuthContextValue = {
    user,
    ready,
    login: async (email, password) => start(await api.login(email, password)),
    register: async (name, email, password) => start(await api.register(name, email, password)),
    logout: forget,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
