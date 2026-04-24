import { mysqlTable, serial, varchar, text, int, timestamp, decimal, mysqlEnum, boolean } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Users table for authentication and profile
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  password: text("password"),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }),
  avatarUrl: text("avatarUrl"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  loginMethod: mysqlEnum("loginMethod", ["local", "google", "facebook"]).default("local").notNull(),
  points: int("points").default(0).notNull(),
  affiliateBalance: decimal("affiliateBalance", { precision: 10, scale: 2 }).default("0.00").notNull(),
  affiliateCode: varchar("affiliateCode", { length: 50 }).unique(),
  referredBy: int("referredBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Categories for products
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  imageUrl: text("imageUrl"),
  type: mysqlEnum("type", ["digital", "physical"]).default("digital").notNull(),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Products table
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 200 }).notNull().unique(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  compareAtPrice: decimal("compareAtPrice", { precision: 10, scale: 2 }),
  imageUrl: text("imageUrl"),
  stock: int("stock").default(0),
  isFeatured: int("isFeatured").default(0).notNull(),
  subtype: mysqlEnum("subtype", ["digital_game", "digital_service", "physical_item"]).default("digital_game").notNull(),
  gameName: varchar("gameName", { length: 100 }),
  shippingCost: decimal("shippingCost", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Orders table
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
  totalAmount: decimal("totalAmount", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "cancelled", "refunded"]).default("pending").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }).notNull(),
  paymentStatus: mysqlEnum("paymentStatus", ["unpaid", "paid", "failed"]).default("unpaid").notNull(),
  customerName: varchar("customerName", { length: 200 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }),
  customerPhone: varchar("customerPhone", { length: 50 }).notNull(),
  notes: text("notes"),
  deliveryAddress: text("deliveryAddress"),
  deliveryDate: varchar("deliveryDate", { length: 50 }),
  pointsUsed: int("pointsUsed").default(0),
  affiliateBalanceUsed: decimal("affiliateBalanceUsed", { precision: 10, scale: 2 }).default("0.00"),
  affiliateCode: varchar("affiliateCode", { length: 50 }),
  proofImageUrl: text("proofImageUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  // Campos legados para compatibilidade (serão ignorados na leitura)
  playerId: varchar("playerId", { length: 100 }),
  playerNickname: varchar("playerNickname", { length: 100 }),
  gameName: varchar("gameName", { length: 100 }),
  productId: int("productId"),
  productName: varchar("productName", { length: 200 }),
  productPrice: decimal("productPrice", { precision: 10, scale: 2 }),
  quantity: int("quantity"),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * Order items for multiple products per order
 */
export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 200 }).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  quantity: int("quantity").notNull(),
  playerId: varchar("playerId", { length: 100 }),
  playerNickname: varchar("playerNickname", { length: 100 }),
  gameName: varchar("gameName", { length: 100 }),
  categoryType: varchar("categoryType", { length: 50 }),
  productSubtype: varchar("productSubtype", { length: 50 }),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

/**
 * Banners for home page
 */
export const banners = mysqlTable("banners", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }),
  imageUrl: text("imageUrl").notNull(),
  linkUrl: text("linkUrl"),
  order: int("order").default(0).notNull(),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Popups for marketing
 */
export const popups = mysqlTable("popups", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }),
  content: text("content"),
  imageUrl: text("imageUrl"),
  linkUrl: text("linkUrl"),
  isActive: int("isActive").default(1).notNull(),
  displayPage: varchar("displayPage", { length: 100 }).default("home").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Blog Posts
 */
export const blogPosts = mysqlTable("blogPosts", {
  id: int("id").autoincrement().primaryKey(),
  authorId: int("authorId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  featuredImage: text("featuredImage"),
  category: varchar("category", { length: 100 }).notNull(),
  status: mysqlEnum("status", ["draft", "pending", "published"]).default("draft").notNull(),
  views: int("views").default(0).notNull(),
  isTrending: int("isTrending").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Blog Comments
 */
export const blogComments = mysqlTable("blogComments", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  userId: int("userId"),
  authorName: varchar("authorName", { length: 100 }).notNull(),
  authorEmail: varchar("authorEmail", { length: 320 }).notNull(),
  content: text("content").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "spam"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Social Links
 */
export const socialLinks = mysqlTable("socialLinks", {
  id: int("id").autoincrement().primaryKey(),
  platform: varchar("platform", { length: 50 }).notNull(),
  url: text("url").notNull(),
  icon: varchar("icon", { length: 50 }),
  isActive: int("isActive").default(1).notNull(),
});

/**
 * User saved IDs for Free Fire
 */
export const userFreeFireIds = mysqlTable("userFreeFireIds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  playerId: varchar("playerId", { length: 100 }).notNull(),
  playerNickname: varchar("playerNickname", { length: 100 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Sales counter settings table for social proof
 */
export const salesCounterSettings = mysqlTable("salesCounterSettings", {
  id: int("id").autoincrement().primaryKey(),
  baseCount: int("baseCount").default(0).notNull(), // Contador base manual
  isAutomatic: int("isAutomatic", { unsigned: true }).default(1).notNull(), // 1 = automático (baseado em pedidos), 0 = manual
  displayPeriod: mysqlEnum("displayPeriod", ["today", "week", "month", "all"]).default("today").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SalesCounterSettings = typeof salesCounterSettings.$inferSelect;
export type InsertSalesCounterSettings = typeof salesCounterSettings.$inferInsert;

/**
 * Settings table for general app configurations
 */
export const settings = mysqlTable("settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

/**
 * Marketing contacts table for manual imports and centralized management
 */
export const marketingContacts = mysqlTable("marketingContacts", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  source: varchar("source", { length: 100 }).default("Importado").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MarketingContact = typeof marketingContacts.$inferSelect;
export type InsertMarketingContact = typeof marketingContacts.$inferInsert;
