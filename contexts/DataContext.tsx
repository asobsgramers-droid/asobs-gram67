import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useAuth, UserProfile } from './AuthContext';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  type: 'text' | 'image' | 'video' | 'voice';
  mediaUri?: string;
  duration?: number;
  timestamp: number;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group' | 'channel';
  name: string;
  avatar: string | null;
  participants: string[];
  admins: string[];
  creatorId: string;
  inviteCode: string;
  lastMessage?: Message;
  description?: string;
  createdAt: number;
}

export interface Contact {
  id: string;
  username: string;
  name: string;
  avatar: string | null;
  bio: string;
  isOnline: boolean;
}

interface DataContextValue {
  chats: Chat[];
  contacts: Contact[];
  blockedUsers: string[];
  getMessages: (chatId: string) => Message[];
  sendMessage: (chatId: string, msg: Omit<Message, 'id' | 'chatId' | 'timestamp'>) => Promise<void>;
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

const DEMO_CONTACTS: Contact[] = [
  { id: 'c1', username: 'john_doe', name: 'John Doe', avatar: null, bio: 'Hey there! I am using Asobs Gram', isOnline: true },
  { id: 'c2', username: 'jane_smith', name: 'Jane Smith', avatar: null, bio: 'Available', isOnline: false },
  { id: 'c3', username: 'alex_dev', name: 'Alex Developer', avatar: null, bio: 'Building cool stuff', isOnline: true },
  { id: 'c4', username: 'sarah_m', name: 'Sarah Miller', avatar: null, bio: 'Love coding!', isOnline: false },
  { id: 'c5', username: 'mike_t', name: 'Mike Turner', avatar: null, bio: 'Photography enthusiast', isOnline: true },
];

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [contacts] = useState<Contact[]>(DEMO_CONTACTS);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [chatsData, msgsData, blockedData] = await Promise.all([
        AsyncStorage.getItem(`chats_${user.id}`),
        AsyncStorage.getItem(`messages_${user.id}`),
        AsyncStorage.getItem(`blocked_${user.id}`),
      ]);
      if (chatsData) setChats(JSON.parse(chatsData));
      if (msgsData) setMessages(JSON.parse(msgsData));
      if (blockedData) setBlockedUsers(JSON.parse(blockedData));
    } catch {}
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const saveChats = async (newChats: Chat[]) => {
    if (!user) return;
    setChats(newChats);
    await AsyncStorage.setItem(`chats_${user.id}`, JSON.stringify(newChats));
  };

  const saveMessages = async (newMsgs: Record<string, Message[]>) => {
    if (!user) return;
    setMessages(newMsgs);
    await AsyncStorage.setItem(`messages_${user.id}`, JSON.stringify(newMsgs));
  };

  const getMessages = useCallback((chatId: string) => messages[chatId] || [], [messages]);

  const sendMessage = useCallback(async (chatId: string, msg: Omit<Message, 'id' | 'chatId' | 'timestamp'>) => {
    if (!user) return;
    const newMsg: Message = {
      ...msg,
      id: Crypto.randomUUID(),
      chatId,
      timestamp: Date.now(),
    };
    const chatMsgs = [...(messages[chatId] || []), newMsg];
    const newMsgs = { ...messages, [chatId]: chatMsgs };
    const newChats = chats.map(c => c.id === chatId ? { ...c, lastMessage: newMsg } : c);
    await saveMessages(newMsgs);
    await saveChats(newChats);

    if (msg.type === 'text') {
      const chat = chats.find(c => c.id === chatId);
      if (chat && chat.type === 'direct') {
        const otherContact = contacts.find(c => chat.participants.includes(c.id));
        if (otherContact) {
          setTimeout(async () => {
            const replies = [
              'Sure thing!', 'Got it, thanks!', 'Sounds good to me',
              'Let me think about that...', 'Absolutely!', 'I agree',
              'Interesting, tell me more', 'Haha, nice one!',
            ];
            const replyMsg: Message = {
              id: Crypto.randomUUID(),
              chatId,
              senderId: otherContact.id,
              text: replies[Math.floor(Math.random() * replies.length)],
              type: 'text',
              timestamp: Date.now(),
            };
            const updatedMsgs = { ...newMsgs, [chatId]: [...chatMsgs, replyMsg] };
            const updatedChats = newChats.map(c => c.id === chatId ? { ...c, lastMessage: replyMsg } : c);
            setMessages(updatedMsgs);
            setChats(updatedChats);
            if (user) {
              await AsyncStorage.setItem(`messages_${user.id}`, JSON.stringify(updatedMsgs));
              await AsyncStorage.setItem(`chats_${user.id}`, JSON.stringify(updatedChats));
            }
          }, 1000 + Math.random() * 2000);
        }
      }
    }
  }, [user, messages, chats, contacts]);

  const createDirectChat = useCallback(async (contactId: string) => {
    if (!user) return '';
    const existing = chats.find(c => c.type === 'direct' && c.participants.includes(contactId));
    if (existing) return existing.id;
    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return '';
    const id = Crypto.randomUUID();
    const chat: Chat = {
      id,
      type: 'direct',
      name: contact.name,
      avatar: contact.avatar,
      participants: [user.id, contactId],
      admins: [],
      creatorId: user.id,
      inviteCode: '',
      createdAt: Date.now(),
    };
    await saveChats([chat, ...chats]);
    return id;
  }, [user, chats, contacts]);

  const createGroup = useCallback(async (name: string, participants: string[], description?: string) => {
    if (!user) return '';
    const id = Crypto.randomUUID();
    const inviteCode = Crypto.randomUUID().slice(0, 8);
    const chat: Chat = {
      id,
      type: 'group',
      name,
      avatar: null,
      participants: [user.id, ...participants],
      admins: [user.id],
      creatorId: user.id,
      inviteCode,
      description: description || '',
      createdAt: Date.now(),
    };
    await saveChats([chat, ...chats]);
    return id;
  }, [user, chats]);

  const createChannel = useCallback(async (name: string, description?: string) => {
    if (!user) return '';
    const id = Crypto.randomUUID();
    const inviteCode = Crypto.randomUUID().slice(0, 8);
    const chat: Chat = {
      id,
      type: 'channel',
      name,
      avatar: null,
      participants: [user.id],
      admins: [user.id],
      creatorId: user.id,
      inviteCode,
      description: description || '',
      createdAt: Date.now(),
    };
    await saveChats([chat, ...chats]);
    return id;
  }, [user, chats]);

  const joinByInvite = useCallback(async (inviteCode: string) => {
    if (!user) return null;
    const chat = chats.find(c => c.inviteCode === inviteCode);
    if (!chat) return null;
    if (chat.participants.includes(user.id)) return chat.id;
    const updated = { ...chat, participants: [...chat.participants, user.id] };
    const newChats = chats.map(c => c.id === chat.id ? updated : c);
    await saveChats(newChats);
    return chat.id;
  }, [user, chats]);

  const blockUser = useCallback(async (userId: string) => {
    if (!user) return;
    const newBlocked = [...blockedUsers, userId];
    setBlockedUsers(newBlocked);
    await AsyncStorage.setItem(`blocked_${user.id}`, JSON.stringify(newBlocked));
  }, [user, blockedUsers]);

  const unblockUser = useCallback(async (userId: string) => {
    if (!user) return;
    const newBlocked = blockedUsers.filter(id => id !== userId);
    setBlockedUsers(newBlocked);
    await AsyncStorage.setItem(`blocked_${user.id}`, JSON.stringify(newBlocked));
  }, [user, blockedUsers]);

  const isBlocked = useCallback((userId: string) => blockedUsers.includes(userId), [blockedUsers]);

  const getContact = useCallback((id: string) => contacts.find(c => c.id === id), [contacts]);

  const deleteChat = useCallback(async (chatId: string) => {
    const newChats = chats.filter(c => c.id !== chatId);
    const newMsgs = { ...messages };
    delete newMsgs[chatId];
    await saveChats(newChats);
    await saveMessages(newMsgs);
  }, [chats, messages]);

  const leaveChat = useCallback(async (chatId: string) => {
    if (!user) return;
    const newChats = chats.map(c => {
      if (c.id === chatId) {
        return { ...c, participants: c.participants.filter(p => p !== user.id) };
      }
      return c;
    }).filter(c => c.participants.length > 0);
    await saveChats(newChats);
  }, [user, chats]);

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
