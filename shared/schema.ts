import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, primaryKey } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  password: text("password").notNull(),
  bio: text("bio").default(""),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chats = pgTable("chats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'direct' | 'group' | 'channel'
  name: text("name").notNull().default(""),
  avatar: text("avatar"),
  description: text("description").default(""),
  creatorId: varchar("creator_id").notNull(),
  inviteCode: text("invite_code").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chatParticipants = pgTable("chat_participants", {
  chatId: varchar("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text("role").default("member"), // 'admin' | 'member'
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.chatId, t.userId] })]);

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatId: varchar("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  text: text("text").default(""),
  type: text("type").notNull().default("text"), // 'text' | 'image' | 'video' | 'voice'
  mediaUri: text("media_uri"),
  duration: integer("duration"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const blockedUsers = pgTable("blocked_users", {
  blockerId: varchar("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  blockedId: varchar("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })]);

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  name: true,
  email: true,
  phone: true,
  password: true,
});

export const signInSchema = z.object({
  emailOrPhone: z.string().min(1),
  password: z.string().min(1),
});

export const createChatSchema = z.object({
  type: z.enum(["direct", "group", "channel"]),
  name: z.string().optional(),
  description: z.string().optional(),
  participantIds: z.array(z.string()).optional(),
  contactId: z.string().optional(),
});

export const sendMessageSchema = z.object({
  text: z.string().optional(),
  type: z.enum(["text", "image", "video", "voice"]).default("text"),
  mediaUri: z.string().optional(),
  duration: z.number().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Chat = typeof chats.$inferSelect;
export type ChatParticipant = typeof chatParticipants.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type BlockedUser = typeof blockedUsers.$inferSelect;
