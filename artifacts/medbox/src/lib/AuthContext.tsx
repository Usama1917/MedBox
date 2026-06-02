import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '@workspace/api-client-react';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (data: AuthResponse) => void;
  logout: () => void;
  isAdmin: boolean;
  isEmployee: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      const authData = localStorage.getItem('medbox_auth');
      if (authData) {
        const parsed = JSON.parse(authData);
        if (parsed.user && parsed.token) {
          setUser(parsed.user);
          setToken(parsed.token);
        }
      }
    } catch (e) {
      // Ignore
    }
  }, []);

  const login = (data: AuthResponse) => {
    localStorage.setItem('medbox_auth', JSON.stringify(data));
    setUser(data.user);
    setToken(data.token);
  };

  const logout = () => {
    localStorage.removeItem('medbox_auth');
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      login, 
      logout,
      isAdmin: user?.role === 'admin',
      isEmployee: user?.role === 'employee'
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
