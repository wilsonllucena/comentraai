import { pgTable, serial, varchar, text, integer, timestamp, pgEnum, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import type { SentimentReport } from "../types.js";

export const creditStatusEnum = pgEnum("credit_status", ["pending", "paid", "expired"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  credits: integer("credits").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const creditTransactions = pgTable("credit_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  packageId: varchar("package_id", { length: 50 }).notNull(),
  credits: integer("credits").notNull(),
  amountCents: integer("amount_cents").notNull(),
  status: creditStatusEnum("status").notNull().default("pending"),
  chargeId: varchar("charge_id", { length: 255 }).notNull().unique(),
  pixCode: text("pix_code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const videosAnalisados = pgTable("videos_analisados", {
  id: serial("id").primaryKey(),
  videoId: varchar("video_id", { length: 20 }).notNull(),
  videoUrl: varchar("video_url", { length: 500 }).notNull(),
  videoTitle: varchar("video_title", { length: 500 }).notNull(),
  language: varchar("language", { length: 50 }).notNull().default("Portuguese (Brazil)"),
  report: jsonb("report").$type<SentimentReport>().notNull(),
  totalComments: integer("total_comments").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_video_language").on(t.videoId, t.language),
]);

export const usersRelations = relations(users, ({ many }) => ({
  transactions: many(creditTransactions),
}));

export const transactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, { fields: [creditTransactions.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
