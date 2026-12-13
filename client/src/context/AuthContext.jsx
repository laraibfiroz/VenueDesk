import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as authApi from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('venuedesk_token'));
  const [loading, setLoading] = useState(Boolean(token));
  const navigate = useNavigate();

  useEffect(() => {
    const onUnauthenticated = () => {
      setUser(null);
      setToken(null);
      navigate('/login');
    };
    window.addEventListener('venuedesk:unauthenticated', onUnauthenticated);
    return () => window.removeEventListener('venuedesk:unauthenticated', onUnauthenticated);
  }, [navigate]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    authApi.me()
      .then((current) => { if (active) setUser(current); })
      .catch(() => {
        localStorage.removeItem('venuedesk_token');
        if (active) { setToken(null); setUser(null); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  async function login(body) {
    const result = await authApi.login(body);
    localStorage.setItem('venuedesk_token', result.token);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function register(body) {
    const result = await authApi.register(body);
    localStorage.setItem('venuedesk_token', result.token);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }

  function logout() {
    localStorage.removeItem('venuedesk_token');
    setToken(null);
    setUser(null);
    navigate('/login');
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
