// Holds the logged-in user for the whole app and exposes login / register / logout.
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token'))); // true while checking a saved token

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  useEffect(() => {
    // If the server ever says 401 (expired or invalid token), forget the token.
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401 && localStorage.getItem('token')) logout();
        return Promise.reject(err);
      },
    );
    // On first load, turn a saved token back into a user.
    if (localStorage.getItem('token')) {
      api
        .get('/auth/me')
        .then((res) => setUser(res.data.user))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => api.interceptors.response.eject(id);
  }, []);

  const saveSession = ({ token, user: u }) => {
    localStorage.setItem('token', token);
    setUser(u);
  };
  const login = async (email, password) => saveSession((await api.post('/auth/login', { email, password })).data);
  const register = async (name, email, password) => saveSession((await api.post('/auth/register', { name, email, password })).data);

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
