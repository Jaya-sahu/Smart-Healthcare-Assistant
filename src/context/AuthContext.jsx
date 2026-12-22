import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

/**
 * Authentication Context
 * 
 * SECURITY NOTE ON TOKEN STORAGE:
 * In this educational demonstration, the JWT is stored in browser localStorage
 * (`sh_auth_token`) to allow simple session restoration across page reloads.
 * In production healthcare systems, authentication tokens should be stored in
 * HttpOnly, Secure, SameSite cookies to protect against Cross-Site Scripting (XSS)
 * attacks. Sensitive clinical data or medical records must NEVER be stored in localStorage.
 */

const AuthContext = createContext(null);

const TOKEN_KEY = 'sh_auth_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  // Clears user state and removes token from storage
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Verify and restore session on mount or token change
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${storedToken}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          if (isMounted) {
            setUser(data.user);
            setToken(storedToken);
          }
        } else {
          // Token is invalid, expired, or rejected by server
          if (isMounted) {
            logout();
          }
        }
      } catch (err) {
        // Network error reaching backend
        console.warn('[Auth] Unable to verify session with backend:', err.message);
        if (isMounted) {
          logout();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    // Listen for 401 Unauthorized events from any API service call
    const handleExpired = () => {
      logout();
    };
    window.addEventListener('sh_auth_expired', handleExpired);

    return () => {
      isMounted = false;
      window.removeEventListener('sh_auth_expired', handleExpired);
    };
  }, [logout]);

  // Login handler
  const login = async (email, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Invalid email or password.'
        };
      }

      // Save token and update state
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);

      return {
        success: true,
        user: data.user
      };
    } catch {
      return {
        success: false,
        error: 'Unable to connect to the authentication server. Please verify the backend is running.'
      };
    }
  };

  // Register handler
  const register = async ({ name, email, password, phone, dateOfBirth, dob }) => {
    try {
      const payload = { name, email, password };
      if (phone) payload.phone = phone;
      const birthDate = dateOfBirth || dob;
      if (birthDate) payload.dateOfBirth = birthDate;

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Registration failed. Please check your details.'
        };
      }

      // Automatically sign in upon successful registration
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);

      return {
        success: true,
        user: data.user
      };
    } catch {
      return {
        success: false,
        error: 'Unable to connect to the registration server. Please verify the backend is running.'
      };
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
