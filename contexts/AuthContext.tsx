import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { apiRequest, getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string | null;
  createdAt: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  signUp: (data: { email: string; phone: string; username: string; name: string; password: string }) => Promise<void>;
  signIn: (data: { emailOrPhone: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const baseUrl = getApiUrl();
        const url = new URL('/api/auth/me', baseUrl);
        const res = await fetch(url.toString(), { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        }
      } catch {}
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  const signUp = useCallback(async (data: { email: string; phone: string; username: string; name: string; password: string }) => {
    const res = await apiRequest('POST', '/api/auth/signup', data);
    const userData = await res.json();
    setUser(userData);
  }, []);

  const signIn = useCallback(async (data: { emailOrPhone: string; password: string }) => {
    const res = await apiRequest('POST', '/api/auth/signin', data);
    const userData = await res.json();
    setUser(userData);
  }, []);

  const signOut = useCallback(async () => {
    await apiRequest('POST', '/api/auth/signout');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    const res = await apiRequest('PUT', '/api/users/profile', updates);
    const userData = await res.json();
    setUser(userData);
  }, []);

  const value = useMemo(() => ({ user, isLoading, signUp, signIn, signOut, updateProfile }), [user, isLoading, signUp, signIn, signOut, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
