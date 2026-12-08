import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api.get('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('cvsu_token')).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('auth:expired', expire);
    return () => window.removeEventListener('auth:expired', expire);
  }, []);

  const finish = ({ token, user }) => { localStorage.setItem('cvsu_token', token); setUser(user); return user; };
  const login = useCallback(async (studentNumber, password) => finish(await api.post('/auth/login', { studentNumber, password })), []);
  const register = useCallback(async (form) => finish(await api.post('/auth/register', form)), []);
  const logout = useCallback(() => { localStorage.removeItem('cvsu_token'); setUser(null); }, []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
