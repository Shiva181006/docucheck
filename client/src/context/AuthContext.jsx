import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'docucheck_token';

/**
 * Extracts a clean, user-friendly error message from an Axios error response.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.errors?.length) {
    return data.errors[0].message;
  }
  if (data?.message) {
    return data.message;
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the server. Please check that the backend is running.';
  }
  return fallback;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() =>
    typeof localStorage !== 'undefined' ? Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)) : false
  );

  // Hydrate the authenticated user on initial load if a token is stored
  useEffect(() => {
    let isMounted = true;

    async function verifyStoredSession() {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!savedToken) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        if (isMounted) {
          setUser(response.data.user);
        }
      } catch (_error) {
        // Token is invalid or expired: clear local auth state cleanly
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    verifyStoredSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const persistSession = (newToken, newUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const register = async ({ name, email, password }) => {
    const response = await api.post('/auth/register', { name, email, password });
    persistSession(response.data.token, response.data.user);
    return response.data.user;
  };

  const login = async ({ email, password }) => {
    const response = await api.post('/auth/login', { email, password });
    persistSession(response.data.token, response.data.user);
    return response.data.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user),
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
