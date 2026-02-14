import { db } from "./db";
import { eq, and, or, desc, inArray } from "drizzle-orm";
import {
  users, chats, chatParticipants, messages, blockedUsers,
  type User, type Chat, type Message, type InsertUser,
} from "@shared/schema";
import bcrypt from "bcrypt";
import crypto from "crypto";

export class DatabaseStorage {
  async createUser(data: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const [user] = await db.insert(users).values({
      ...data,
      password: hashedPassword,
    }).returning();
    return user;
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user;
  }

  async findUserByCredential(emailOrPhone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      or(
        eq(users.email, emailOrPhone),
        eq(users.phone, emailOrPhone),
        eq(users.username, emailOrPhone),
      )
    );
    return user;
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async updateUser(id: string, data: Partial<Pick<User, 'name' | 'username' | 'bio' | 'avatar'>>): Promise<User | undefined> {
    const [updated] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return updated;
  }

  async getAllUsers(): Promise<Omit<User, 'password'>[]> {
    const allUsers = await db.select({
      id: users.id,
      username: users.username,
      name: users.name,
      email: users.email,
      phone: users.phone,
      bio: users.bio,
      avatar: users.avatar,
      createdAt: users.createdAt,
    }).from(users);
    return allUsers as any;
  }

  // Chats
  async createChat(data: { type: string; name: string; description?: string; creatorId: string; participantIds: string[] }): Promise<Chat> {
    const inviteCode = data.type !== 'direct' ? crypto.randomBytes(4).toString('hex') : '';
    const [chat] = await db.insert(chats).values({
      type: data.type,
      name: data.name,
      description: data.description || '',
      creatorId: data.creatorId,
      inviteCode,
    }).returning();

    const participants = data.participantIds.map(userId => ({
      chatId: chat.id,
      userId,
      role: userId === data.creatorId ? 'admin' : 'member',
    }));
    if (participants.length > 0) {
      await db.insert(chatParticipants).values(participants);
    }

    return chat;
  }

  async getChatById(chatId: string): Promise<Chat | undefined> {
    const [chat] = await db.select().from(chats).where(eq(chats.id, chatId));
    return chat;
  }

  async getUserChats(userId: string): Promise<any[]> {
    const participantRows = await db.select().from(chatParticipants)
      .where(eq(chatParticipants.userId, userId));

    if (participantRows.length === 0) return [];

    const chatIds = participantRows.map(p => p.chatId);
    const chatList = await db.select().from(chats)
      .where(inArray(chats.id, chatIds))
      .orderBy(desc(chats.createdAt));

    const result = [];
    for (const chat of chatList) {
      const participants = await db.select().from(chatParticipants)
        .where(eq(chatParticipants.chatId, chat.id));

      const lastMsgArr = await db.select().from(messages)
        .where(eq(messages.chatId, chat.id))
        .orderBy(desc(messages.createdAt))
        .limit(1);

      result.push({
        ...chat,
        participants: participants.map(p => ({ userId: p.userId, role: p.role })),
        lastMessage: lastMsgArr[0] || null,
      });
    }

    result.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt?.getTime() || a.createdAt.getTime();
      const bTime = b.lastMessage?.createdAt?.getTime() || b.createdAt.getTime();
      return bTime - aTime;
    });

    return result;
  }

  async findDirectChat(userId1: string, userId2: string): Promise<Chat | undefined> {
    const user1Chats = await db.select({ chatId: chatParticipants.chatId })
      .from(chatParticipants).where(eq(chatParticipants.userId, userId1));

    for (const row of user1Chats) {
      const [chat] = await db.select().from(chats)
        .where(and(eq(chats.id, row.chatId), eq(chats.type, 'direct')));
      if (!chat) continue;

      const otherParticipant = await db.select().from(chatParticipants)
        .where(and(eq(chatParticipants.chatId, chat.id), eq(chatParticipants.userId, userId2)));
      if (otherParticipant.length > 0) return chat;
    }
    return undefined;
  }

  async getChatParticipants(chatId: string) {
    return db.select().from(chatParticipants)
      .where(eq(chatParticipants.chatId, chatId));
  }

  async isParticipant(chatId: string, userId: string): Promise<boolean> {
    const [row] = await db.select().from(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)));
    return !!row;
  }

  async joinChat(chatId: string, userId: string, role = 'member') {
    const exists = await this.isParticipant(chatId, userId);
    if (exists) return;
    await db.insert(chatParticipants).values({ chatId, userId, role });
  }

  async leaveChat(chatId: string, userId: string) {
    await db.delete(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)));
  }

  async deleteChat(chatId: string) {
    await db.delete(chats).where(eq(chats.id, chatId));
  }

  async getChatByInviteCode(code: string): Promise<Chat | undefined> {
    const [chat] = await db.select().from(chats).where(eq(chats.inviteCode, code));
    return chat;
  }

  // Messages
  async getMessages(chatId: string, limit = 100): Promise<Message[]> {
    return db.select().from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  }

  async sendMessage(data: { chatId: string; senderId: string; text?: string; type: string; mediaUri?: string; duration?: number }): Promise<Message> {
    const [msg] = await db.insert(messages).values({
      chatId: data.chatId,
      senderId: data.senderId,
      text: data.text || '',
      type: data.type,
      mediaUri: data.mediaUri,
      duration: data.duration,
    }).returning();
    return msg;
  }

  // Blocked users
  async blockUser(blockerId: string, blockedId: string) {
    try {
      await db.insert(blockedUsers).values({ blockerId, blockedId });
    } catch {}
  }

  async unblockUser(blockerId: string, blockedId: string) {
    await db.delete(blockedUsers)
      .where(and(eq(blockedUsers.blockerId, blockerId), eq(blockedUsers.blockedId, blockedId)));
  }

  async getBlockedUsers(userId: string): Promise<string[]> {
    const rows = await db.select().from(blockedUsers)
      .where(eq(blockedUsers.blockerId, userId));
    return rows.map(r => r.blockedId);
  }

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const [row] = await db.select().from(blockedUsers)
      .where(and(eq(blockedUsers.blockerId, blockerId), eq(blockedUsers.blockedId, blockedId)));
    return !!row;
  }
}

export const storage = new DatabaseStorage();
