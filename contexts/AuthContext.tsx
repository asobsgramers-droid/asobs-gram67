import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string | null;
  createdAt: number;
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
    AsyncStorage.getItem('current_user').then((val) => {
      if (val) {
        try { setUser(JSON.parse(val)); } catch {}
      }
      setIsLoading(false);
    });
  }, []);

  const signUp = async (data: { email: string; phone: string; username: string; name: string; password: string }) => {
    const accounts = JSON.parse((await AsyncStorage.getItem('accounts')) || '[]');
    const exists = accounts.find((a: any) => a.email === data.email || a.username === data.username || a.phone === data.phone);
    if (exists) throw new Error('Account already exists');

    const id = Crypto.randomUUID();
    const profile: UserProfile = {
      id,
      username: data.username,
      name: data.name,
      email: data.email,
      phone: data.phone,
      bio: '',
      avatar: null,
      createdAt: Date.now(),
    };
    accounts.push({ ...profile, password: data.password });
    await AsyncStorage.setItem('accounts', JSON.stringify(accounts));
    await AsyncStorage.setItem('current_user', JSON.stringify(profile));
    setUser(profile);
  };

  const signIn = async (data: { emailOrPhone: string; password: string }) => {
    const accounts = JSON.parse((await AsyncStorage.getItem('accounts')) || '[]');
    const account = accounts.find(
      (a: any) => (a.email === data.emailOrPhone || a.phone === data.emailOrPhone || a.username === data.emailOrPhone) && a.password === data.password
    );
    if (!account) throw new Error('Invalid credentials');
    const { password, ...profile } = account;
    await AsyncStorage.setItem('current_user', JSON.stringify(profile));
    setUser(profile);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem('current_user');
    setUser(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    setUser(updated);
    await AsyncStorage.setItem('current_user', JSON.stringify(updated));
    const accounts = JSON.parse((await AsyncStorage.getItem('accounts')) || '[]');
    const idx = accounts.findIndex((a: any) => a.id === user.id);
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...updates };
      await AsyncStorage.setItem('accounts', JSON.stringify(accounts));
    }
  };

  const value = useMemo(() => ({ user, isLoading, signUp, signIn, signOut, updateProfile }), [user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
