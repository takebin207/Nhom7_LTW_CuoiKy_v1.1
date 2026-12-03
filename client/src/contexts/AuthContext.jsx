import { createContext, useCallback, useEffect, useState } from 'react';
import authApi from '../api/authApi';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // dang kiem tra token luc moi vao trang -> chua biet da dang nhap hay chua
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  // F5 trang: con token thi goi /auth/me de lay lai user
  useEffect(() => {
    if (!localStorage.getItem('token')) return;

    authApi
      .getMe()
      .then((me) => setUser(me))
      .catch(() => logout())
      .finally(() => setChecking(false));
  }, [logout]);

  // axiosClient phat su kien nay khi gap 401
  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (data) => {
    const res = await authApi.register(data);
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  };

  const value = { user, checking, login, register, logout, setUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
