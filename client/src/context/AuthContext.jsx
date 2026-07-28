import { createContext, useContext, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lm_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('lm_token', data.token);
    localStorage.setItem('lm_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const signup = async (email, password, role) => {
    // No token is returned here on purpose (see server/routes/auth.js) --
    // the account isn't usable until verified, so we don't log them in yet.
    const data = await api.post('/auth/signup', { email, password, role });
    return data;
  };

  const logout = () => {
    localStorage.removeItem('lm_token');
    localStorage.removeItem('lm_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
