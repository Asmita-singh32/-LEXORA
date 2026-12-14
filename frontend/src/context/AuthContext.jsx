import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalDocuments: 0,
    readyDocuments: 0,
    totalPages: 0,
    totalChunks: 0,
    totalChats: 0,
  });
  const [token, setToken] = useState(() => localStorage.getItem('lexora_token'));
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('lexora_token');
    setToken(null);
    setUser(null);
    setStats({
      totalDocuments: 0,
      readyDocuments: 0,
      totalPages: 0,
      totalChunks: 0,
      totalChats: 0,
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('lexora_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const data = await authAPI.me();
      setUser(data.user);
      if (data.stats) setStats(data.stats);
      return data;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('lexora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lexora:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (email, password) => {
    const data = await authAPI.login({ email, password });
    localStorage.setItem('lexora_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await refreshProfile();
    return data;
  };

  const register = async (payload) => {
    const data = await authAPI.register(payload);
    localStorage.setItem('lexora_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await refreshProfile();
    return data;
  };

  const updateProfile = async (payload) => {
    const data = await authAPI.updateProfile(payload);
    setUser(data.user);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
