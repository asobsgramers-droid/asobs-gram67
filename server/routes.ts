import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";
import {
  insertUserSchema, signInSchema, createChatSchema, sendMessageSchema,
} from "@shared/schema";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  const PgSession = connectPgSimple(session);

  app.use(
    session({
      store: new PgSession({
        pool: pool as any,
        tableName: "session",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "asobs-gram-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      },
    })
  );

  // Auth routes
  app.post("/api/auth/signup", async (req: Request, res: Response) => {
    try {
      const parsed = insertUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });
      }
      const { email, username, phone } = parsed.data;

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) return res.status(400).json({ message: "Email already registered" });

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) return res.status(400).json({ message: "Username already taken" });

      const existingPhone = await storage.getUserByPhone(phone);
      if (existingPhone) return res.status(400).json({ message: "Phone number already registered" });

      const user = await storage.createUser(parsed.data);
      req.session.userId = user.id;

      const { password, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (err: any) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/auth/signin", async (req: Request, res: Response) => {
    try {
      const parsed = signInSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const user = await storage.findUserByCredential(parsed.data.emailOrPhone);
      if (!user) return res.status(401).json({ message: "Invalid credentials" });

      const valid = await storage.verifyPassword(user, parsed.data.password);
      if (!valid) return res.status(401).json({ message: "Invalid credentials" });

      req.session.userId = user.id;
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } catch (err) {
      console.error("Signin error:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/auth/signout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ message: "Failed to sign out" });
      res.json({ message: "Signed out" });
    });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUserById(req.session.userId);
    if (!user) return res.status(401).json({ message: "User not found" });
    const { password, ...safeUser } = user;
    res.json(safeUser);
  });

  // User routes
  app.get("/api/users", requireAuth, async (req: Request, res: Response) => {
    const allUsers = await storage.getAllUsers();
    const filtered = allUsers.filter(u => u.id !== req.session.userId);
    res.json(filtered);
  });

  app.put("/api/users/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const { name, username, bio, avatar } = req.body;
      const updated = await storage.updateUser(req.session.userId!, { name, username, bio, avatar });
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password, ...safeUser } = updated;
      res.json(safeUser);
    } catch (err) {
      console.error("Update profile error:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Chat routes
  app.get("/api/chats", requireAuth, async (req: Request, res: Response) => {
    const userChats = await storage.getUserChats(req.session.userId!);
    res.json(userChats);
  });

  app.post("/api/chats", requireAuth, async (req: Request, res: Response) => {
    try {
      const parsed = createChatSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const userId = req.session.userId!;
      const { type, name, description, participantIds, contactId } = parsed.data;

      if (type === "direct") {
        if (!contactId) return res.status(400).json({ message: "contactId required for direct chat" });
        const existing = await storage.findDirectChat(userId, contactId);
        if (existing) {
          return res.json(existing);
        }
        const otherUser = await storage.getUserById(contactId);
        const chatName = otherUser?.name || "Chat";
        const chat = await storage.createChat({
          type: "direct",
          name: chatName,
          creatorId: userId,
          participantIds: [userId, contactId],
        });
        return res.status(201).json(chat);
      }

      if (type === "group") {
        if (!name) return res.status(400).json({ message: "Name required for group" });
        const allParticipants = [userId, ...(participantIds || [])];
        const chat = await storage.createChat({
          type: "group",
          name,
          description,
          creatorId: userId,
          participantIds: allParticipants,
        });
        return res.status(201).json(chat);
      }

      if (type === "channel") {
        if (!name) return res.status(400).json({ message: "Name required for channel" });
        const chat = await storage.createChat({
          type: "channel",
          name,
          description,
          creatorId: userId,
          participantIds: [userId],
        });
        return res.status(201).json(chat);
      }

      res.status(400).json({ message: "Invalid chat type" });
    } catch (err) {
      console.error("Create chat error:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/chats/:chatId", requireAuth, async (req: Request, res: Response) => {
    const chat = await storage.getChatById(req.params.chatId);
    if (!chat) return res.status(404).json({ message: "Chat not found" });

    const isP = await storage.isParticipant(chat.id, req.session.userId!);
    if (!isP) return res.status(403).json({ message: "Not a participant" });

    const participants = await storage.getChatParticipants(chat.id);
    res.json({ ...chat, participants: participants.map(p => ({ userId: p.userId, role: p.role })) });
  });

  app.delete("/api/chats/:chatId", requireAuth, async (req: Request, res: Response) => {
    const chat = await storage.getChatById(req.params.chatId);
    if (!chat) return res.status(404).json({ message: "Chat not found" });
    if (chat.creatorId !== req.session.userId) {
      return res.status(403).json({ message: "Only creator can delete" });
    }
    await storage.deleteChat(chat.id);
    res.json({ message: "Deleted" });
  });

  app.post("/api/chats/:chatId/leave", requireAuth, async (req: Request, res: Response) => {
    await storage.leaveChat(req.params.chatId, req.session.userId!);
    res.json({ message: "Left chat" });
  });

  // Join by invite
  app.post("/api/chats/join/:inviteCode", requireAuth, async (req: Request, res: Response) => {
    const chat = await storage.getChatByInviteCode(req.params.inviteCode);
    if (!chat) return res.status(404).json({ message: "Invalid invite code" });

    await storage.joinChat(chat.id, req.session.userId!);
    res.json(chat);
  });

  // Messages
  app.get("/api/chats/:chatId/messages", requireAuth, async (req: Request, res: Response) => {
    const isP = await storage.isParticipant(req.params.chatId, req.session.userId!);
    if (!isP) return res.status(403).json({ message: "Not a participant" });

    const msgs = await storage.getMessages(req.params.chatId);
    res.json(msgs.reverse());
  });

  app.post("/api/chats/:chatId/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const parsed = sendMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const isP = await storage.isParticipant(req.params.chatId, req.session.userId!);
      if (!isP) return res.status(403).json({ message: "Not a participant" });

      const chat = await storage.getChatById(req.params.chatId);
      if (chat?.type === 'channel') {
        const participants = await storage.getChatParticipants(req.params.chatId);
        const userP = participants.find(p => p.userId === req.session.userId);
        if (userP?.role !== 'admin') {
          return res.status(403).json({ message: "Only admins can post in channels" });
        }
      }

      const msg = await storage.sendMessage({
        chatId: req.params.chatId,
        senderId: req.session.userId!,
        text: parsed.data.text,
        type: parsed.data.type,
        mediaUri: parsed.data.mediaUri,
        duration: parsed.data.duration,
      });

      res.status(201).json(msg);
    } catch (err) {
      console.error("Send message error:", err);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Blocked users
  app.get("/api/blocked", requireAuth, async (req: Request, res: Response) => {
    const blockedIds = await storage.getBlockedUsers(req.session.userId!);
    res.json(blockedIds);
  });

  app.post("/api/blocked/:userId", requireAuth, async (req: Request, res: Response) => {
    await storage.blockUser(req.session.userId!, req.params.userId);
    res.json({ message: "Blocked" });
  });

  app.delete("/api/blocked/:userId", requireAuth, async (req: Request, res: Response) => {
    await storage.unblockUser(req.session.userId!, req.params.userId);
    res.json({ message: "Unblocked" });
  });

  const httpServer = createServer(app);
  return httpServer;
}
