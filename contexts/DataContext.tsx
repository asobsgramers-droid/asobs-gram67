import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { useAuth, UserProfile } from './AuthContext';
import { apiRequest, getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  type: 'text' | 'image' | 'video' | 'voice';
  mediaUri?: string;
  duration?: number;
  createdAt: string;
}

export interface ChatParticipant {
  userId: string;
  role: string;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group' | 'channel';
  name: string;
  avatar: string | null;
  description?: string;
  creatorId: string;
  inviteCode: string;
  participants: ChatParticipant[];
  lastMessage?: Message;
  createdAt: string;
}

export interface Contact {
  id: string;
  username: string;
  name: string;
  avatar: string | null;
  bio: string;
}

interface DataContextValue {
  chats: Chat[];
  contacts: Contact[];
  blockedUsers: string[];
  getMessages: (chatId: string) => Promise<Message[]>;
  sendMessage: (chatId: string, msg: { senderId: string; text?: string; type: string; mediaUri?: string; duration?: number }) => Promise<void>;
  createDirectChat: (contactId: string) => Promise<string>;
  createGroup: (name: string, participants: string[], description?: string) => Promise<string>;
  createChannel: (name: string, description?: string) => Promise<string>;
  joinByInvite: (inviteCode: string) => Promise<string | null>;
  blockUser: (userId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  isBlocked: (userId: string) => boolean;
  getContact: (id: string) => Contact | undefined;
  deleteChat: (chatId: string) => Promise<void>;
  leaveChat: (chatId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    if (!user) {
      setChats([]);
      setContacts([]);
      setBlockedUsers([]);
      return;
    }
    try {
      const baseUrl = getApiUrl();

      const [chatsRes, usersRes, blockedRes] = await Promise.all([
        fetch(new URL('/api/chats', baseUrl).toString(), { credentials: 'include' }),
        fetch(new URL('/api/users', baseUrl).toString(), { credentials: 'include' }),
        fetch(new URL('/api/blocked', baseUrl).toString(), { credentials: 'include' }),
      ]);

      if (chatsRes.ok) {
        const data = await chatsRes.json();
        setChats(data);
      }
      if (usersRes.ok) {
        const data = await usersRes.json();
        setContacts(data.map((u: any) => ({
          id: u.id,
          username: u.username,
          name: u.name,
          avatar: u.avatar,
          bio: u.bio || '',
        })));
      }
      if (blockedRes.ok) {
        const data = await blockedRes.json();
        setBlockedUsers(data);
      }
    } catch (err) {
      console.error('Load data error:', err);
    }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const getMessages = useCallback(async (chatId: string): Promise<Message[]> => {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL(`/api/chats/${chatId}/messages`, baseUrl).toString(), { credentials: 'include' });
      if (res.ok) return await res.json();
    } catch (err) {
      console.error('Get messages error:', err);
    }
    return [];
  }, []);

  const sendMessage = useCallback(async (chatId: string, msg: { senderId: string; text?: string; type: string; mediaUri?: string; duration?: number }) => {
    await apiRequest('POST', `/api/chats/${chatId}/messages`, {
      text: msg.text,
      type: msg.type,
      mediaUri: msg.mediaUri,
      duration: msg.duration,
    });
    await loadData();
  }, [loadData]);

  const createDirectChat = useCallback(async (contactId: string) => {
    const res = await apiRequest('POST', '/api/chats', {
      type: 'direct',
      contactId,
    });
    const chat = await res.json();
    await loadData();
    return chat.id;
  }, [loadData]);

  const createGroup = useCallback(async (name: string, participants: string[], description?: string) => {
    const res = await apiRequest('POST', '/api/chats', {
      type: 'group',
      name,
      description,
      participantIds: participants,
    });
    const chat = await res.json();
    await loadData();
    return chat.id;
  }, [loadData]);

  const createChannel = useCallback(async (name: string, description?: string) => {
    const res = await apiRequest('POST', '/api/chats', {
      type: 'channel',
      name,
      description,
    });
    const chat = await res.json();
    await loadData();
    return chat.id;
  }, [loadData]);

  const joinByInvite = useCallback(async (inviteCode: string) => {
    try {
      const res = await apiRequest('POST', `/api/chats/join/${inviteCode}`);
      const chat = await res.json();
      await loadData();
      return chat.id;
    } catch {
      return null;
    }
  }, [loadData]);

  const blockUser = useCallback(async (userId: string) => {
    await apiRequest('POST', `/api/blocked/${userId}`);
    setBlockedUsers(prev => [...prev, userId]);
  }, []);

  const unblockUser = useCallback(async (userId: string) => {
    await apiRequest('DELETE', `/api/blocked/${userId}`);
    setBlockedUsers(prev => prev.filter(id => id !== userId));
  }, []);

  const isBlocked = useCallback((userId: string) => blockedUsers.includes(userId), [blockedUsers]);

  const getContact = useCallback((id: string) => contacts.find(c => c.id === id), [contacts]);

  const deleteChat = useCallback(async (chatId: string) => {
    await apiRequest('DELETE', `/api/chats/${chatId}`);
    setChats(prev => prev.filter(c => c.id !== chatId));
  }, []);

  const leaveChat = useCallback(async (chatId: string) => {
    await apiRequest('POST', `/api/chats/${chatId}/leave`);
    setChats(prev => prev.filter(c => c.id !== chatId));
  }, []);

  const value = useMemo(() => ({
    chats, contacts, blockedUsers, getMessages, sendMessage,
    createDirectChat, createGroup, createChannel, joinByInvite,
    blockUser, unblockUser, isBlocked, getContact, deleteChat, leaveChat,
    refreshData: loadData,
  }), [chats, contacts, blockedUsers, getMessages, sendMessage, createDirectChat, createGroup, createChannel, joinByInvite, blockUser, unblockUser, isBlocked, getContact, deleteChat, leaveChat, loadData]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
