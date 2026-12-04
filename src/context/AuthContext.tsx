import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  getStaffSession,
  staffLogout,
  getInMemoryStaffSession,
} from '../services/staffAuthService';

interface AuthContextType {
  isAdmin: boolean;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    const existing = getInMemoryStaffSession();
    return Boolean(existing?.authenticated && existing.role === 'admin');
  });

  useEffect(() => {
    let active = true;
    getStaffSession()
      .then((session) => {
        if (!active) return;
        if (session.authenticated && session.role === 'admin') {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
        }
      })
      .catch(() => {
        // Keep current in-memory state if transient network issue
      });
    return () => {
      active = false;
    };
  }, []);

  const login = () => {
    setIsAdmin(true);
  };

  const logout = () => {
    setIsAdmin(false);
    staffLogout().catch(() => {});
  };

  return (
    <AuthContext.Provider value={{ isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
