import { pgTable, serial, text, numeric, boolean, date, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  savingsScore: integer("savings_score").notNull().default(100),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscriptionsTable = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  billingCycle: text("billing_cycle").notNull().default("monthly"),
  startDate: date("start_date").notNull(),
  nextRenewalDate: date("next_renewal_date").notNull(),
  autoRenew: boolean("auto_renew").notNull().default(true),
  category: text("category").notNull().default("other"),
  logoColor: text("logo_color").notNull().default("#7c3aed"),
  isActive: boolean("is_active").notNull().default(true),
  lastUsedDate: date("last_used_date"),
  isWasted: boolean("is_wasted").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptionsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  paidAt: timestamp("paid_at").notNull().defaultNow(),
  status: text("status").notNull().default("success"),
});

export const insertSubscriptionSchema = createInsertSchema(subscriptionsTable).omit({
  id: true,
  userId: true,
  isWasted: true,
  createdAt: true,
  updatedAt: true,
});

export const updateSubscriptionSchema = createInsertSchema(subscriptionsTable).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
export type Subscription = typeof subscriptionsTable.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
