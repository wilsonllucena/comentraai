import { mysqlTable, int, varchar, text, timestamp, mysqlEnum, json } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";
import type { SentimentReport } from "../types.js";

export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  credits: int("credits").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const creditTransactions = mysqlTable("credit_transactions", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id").notNull().references(() => users.id),
  packageId: varchar("package_id", { length: 50 }).notNull(),
  credits: int("credits").notNull(),
  amountCents: int("amount_cents").notNull(),
  status: mysqlEnum("status", ["pending", "paid", "expired"]).notNull().default("pending"),
  chargeId: varchar("charge_id", { length: 255 }).notNull().unique(),
  pixCode: text("pix_code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const videosAnalisados = mysqlTable("videos_analisados", {
  id: int("id").primaryKey().autoincrement(),
  videoId: varchar("video_id", { length: 20 }).notNull(),
  videoUrl: varchar("video_url", { length: 500 }).notNull(),
  videoTitle: varchar("video_title", { length: 500 }).notNull(),
  language: varchar("language", { length: 50 }).notNull().default("Portuguese (Brazil)"),
  report: json("report").$type<SentimentReport>().notNull(),
  totalComments: int("total_comments").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  transactions: many(creditTransactions),
}));

export const transactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, { fields: [creditTransactions.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
