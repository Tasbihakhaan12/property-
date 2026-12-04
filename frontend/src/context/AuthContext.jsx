import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('token', d.token); setUser(d.user); return d.user;
  }, []);
  const register = useCallback(async (form) => {
    const d = await api('/auth/register', { method: 'POST', body: form });
    localStorage.setItem('token', d.token); setUser(d.user); return d.user;
  }, []);
  const logout = useCallback(() => { localStorage.removeItem('token'); setUser(null); }, []);

  return <Ctx.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
