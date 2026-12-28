import { date, index, int, json, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  firstName: varchar("firstName", { length: 100 }),
  lastName: varchar("lastName", { length: 100 }),
  email: varchar("email", { length: 320 }).unique(),
  phone: varchar("phone", { length: 50 }),
  password: text("password"), // Hashed password for local auth
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  points: int("points").default(0).notNull(), // Novo campo para o sistema de pontos
  
  // Novos campos para afiliados
  affiliateCode: varchar("affiliateCode", { length: 50 }).unique(),
  affiliateBalance: int("affiliateBalance").default(0).notNull(), // Em centavos
  
  // Colunas existentes no banco de dados
  deliveryAddress: text("deliveryAddress"),
  avatarUrl: text("avatarUrl"),
  /** Identidade pública opcional usada nos posts do blog. */
  creatorName: varchar("creatorName", { length: 120 }),
  creatorAvatarUrl: text("creatorAvatarUrl"),

  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** One-time tokens used for password recovery. The raw token is never stored. */
export const passwordResetTokens = mysqlTable("passwordResetTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  attempts: int("attempts", { unsigned: true }).default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  tokenHashIdx: index("passwordResetTokens_tokenHash_idx").on(table.tokenHash),
  userIdIdx: index("passwordResetTokens_userId_idx").on(table.userId),
}));

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;

/**
 * Categories table for game categories
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  imageUrl: text("imageUrl"),
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  showOnHome: int("showOnHome", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  isActiveIdx: index("isActive_idx").on(table.isActive),
}));

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Products table for game recharge products
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 200 }).notNull().unique(),
  description: text("description"),
  shortDescription: varchar("shortDescription", { length: 500 }),
  imageUrl: text("imageUrl"),
  price: int("price").notNull(), // Price in Kwanzas (cents)
  originalPrice: int("originalPrice"), // Original price for discounts
  bonus: varchar("bonus", { length: 200 }),
  
  // Novos campos para suportar produtos físicos e mídia
  categoryType: mysqlEnum("categoryType", ["digital", "physical"]).default("digital").notNull(),
  productSubtype: mysqlEnum("productSubtype", ["physical", "digital_game", "digital_other"]).default("digital_game").notNull(),
  requiresPlayerId: int("requiresPlayerId", { unsigned: true }).default(0).notNull(), // 1 = ID obrigatório no checkout
  subCategory: varchar("subCategory", { length: 100 }),
  shippingCost: int("shippingCost").default(0).notNull(), // Custo do frete em Kwanzas (cents)
  additionalImages: json("additionalImages").$type<string[]>(), // Array de URLs de imagens
  videoUrl: text("videoUrl"),
  
  isDynamic: int("isDynamic", { unsigned: true }).default(0).notNull(), // 1 = produto dinâmico (preço vem das variantes)
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  isFeatured: int("isFeatured", { unsigned: true }).default(0).notNull(),
  salesCount: int("salesCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  categoryIdIdx: index("categoryId_idx").on(table.categoryId),
  isActiveIdx: index("isActive_idx").on(table.isActive),
  isFeaturedIdx: index("isFeatured_idx").on(table.isFeatured),
}));

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Orders table for customer orders (main order header)
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
  userId: int("userId"),
  customerName: varchar("customerName", { length: 200 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }),
  customerPhone: varchar("customerPhone", { length: 50 }).notNull(),
  whatsappOptIn: int("whatsappOptIn", { unsigned: true }).default(0).notNull(),
  totalAmount: int("totalAmount").notNull(),
  paymentMethod: mysqlEnum("paymentMethod", ["express", "paypay", "unitel", "iban_bai", "iban_bfa", "presencial", "whatsapp"]).notNull(),
  status: mysqlEnum("status", ["pending", "paid", "processing", "completed", "cancelled", "refunded"]).default("pending").notNull(),
  // Referência curta apresentada ao cliente no momento do pagamento.
  paymentReference: varchar("paymentReference", { length: 12 }),
  proofUrl: text("proofUrl"),
  proofFileKey: text("proofFileKey"),
  proofFileName: varchar("proofFileName", { length: 255 }),
  proofMimeType: varchar("proofMimeType", { length: 100 }),
  proofUploadedAt: timestamp("proofUploadedAt"),
  notes: text("notes"),
  adminNotes: text("adminNotes"),
  
  // Atribuição de afiliado e benefícios aplicados no checkout.
  affiliateCode: varchar("affiliateCode", { length: 50 }),
  pointsUsed: int("pointsUsed").default(0).notNull(),
  affiliateBalanceUsed: int("affiliateBalanceUsed").default(0).notNull(),
  pointsAwarded: int("pointsAwarded", { unsigned: true }).default(0).notNull(),
  benefitsReverted: int("benefitsReverted", { unsigned: true }).default(0).notNull(),
  deliveryAddress: text("deliveryAddress"),

  shippingCost: int("shippingCost").default(0).notNull(),
  deliveryDate: date("deliveryDate"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  statusIdx: index("status_idx").on(table.status),
  createdAtIdx: index("createdAt_idx").on(table.createdAt),
  affiliateCodeIdx: index("affiliateCode_idx").on(table.affiliateCode),
  paymentReferenceIdx: uniqueIndex("orders_payment_reference_unique").on(table.paymentReference),
}));

/**
 * Opaque short links for customer order tracking. Only the token hash is stored.
 */
export const orderTrackingLinks = mysqlTable("orderTrackingLinks", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  tokenHashUniqueIdx: uniqueIndex("orderTrackingLinks_tokenHash_uq").on(table.tokenHash),
  orderIdIdx: index("orderTrackingLinks_orderId_idx").on(table.orderId),
  expiresAtIdx: index("orderTrackingLinks_expiresAt_idx").on(table.expiresAt),
}));
export type OrderTrackingLink = typeof orderTrackingLinks.$inferSelect;
export type InsertOrderTrackingLink = typeof orderTrackingLinks.$inferInsert;

/**
 * Affiliate Commissions table
 */
export const affiliateCommissions = mysqlTable("affiliateCommissions", {
  id: int("id").autoincrement().primaryKey(),
  affiliateId: int("affiliateId").notNull(),
  orderId: int("orderId").notNull(),
  amount: int("amount").notNull(), // Comissão em centavos (10% do totalAmount)
  status: mysqlEnum("status", ["pending", "valid", "cancelled"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  orderUniqueIdx: uniqueIndex("affiliateCommissions_order_unique").on(table.orderId),
  affiliateStatusIdx: index("affiliateCommissions_affiliate_status_idx").on(table.affiliateId, table.status),
}));

/**
 * Affiliate Withdrawals table
 */
export const affiliateWithdrawals = mysqlTable("affiliateWithdrawals", {
  id: int("id").autoincrement().primaryKey(),
  affiliateId: int("affiliateId").notNull(),
  amount: int("amount").notNull(),
  status: mysqlEnum("status", ["pending", "completed", "rejected"]).default("pending").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 100 }).notNull(),
  paymentDetails: text("paymentDetails").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Order items table for storing individual items in an order
 */
export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 200 }).notNull(),
  productPrice: int("productPrice").notNull(),
  quantity: int("quantity").default(1).notNull(),
  gameName: varchar("gameName", { length: 100 }).notNull(),
  playerId: varchar("playerId", { length: 100 }).notNull(),
  playerNickname: varchar("playerNickname", { length: 100 }),
  status: mysqlEnum("status", ["pending", "processing", "completed", "cancelled"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  orderIdIdx: index("orderId_idx").on(table.orderId),
  productIdIdx: index("productId_idx").on(table.productId),
}));

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

export type AffiliateCommission = typeof affiliateCommissions.$inferSelect;
export type InsertAffiliateCommission = typeof affiliateCommissions.$inferInsert;

/**
 * Eventos de comunicação idempotentes para afiliados e recuperação de vendas.
 * A tabela é independente dos dados comerciais existentes.
 */
export const affiliateNotificationEvents = mysqlTable("affiliateNotificationEvents", {
  id: int("id").autoincrement().primaryKey(),
  eventKey: varchar("eventKey", { length: 180 }).notNull().unique(),
  affiliateId: int("affiliateId").notNull(),
  orderId: int("orderId"),
  eventType: mysqlEnum("eventType", ["sale_created", "sale_completed", "cart_recovery", "welcome"]).notNull(),
  channel: mysqlEnum("channel", ["email", "sms"]).notNull(),
  destination: varchar("destination", { length: 320 }).notNull(),
  status: mysqlEnum("status", ["queued", "sent", "failed"]).default("queued").notNull(),
  providerId: varchar("providerId", { length: 255 }),
  errorMessage: text("errorMessage"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  affiliateTypeIdx: index("affiliateNotificationEvents_affiliate_type_idx").on(table.affiliateId, table.eventType),
  orderTypeIdx: index("affiliateNotificationEvents_order_type_idx").on(table.orderId, table.eventType),
}));

export type AffiliateNotificationEvent = typeof affiliateNotificationEvents.$inferSelect;
export type InsertAffiliateNotificationEvent = typeof affiliateNotificationEvents.$inferInsert;

/**
 * Modelos editáveis pela equipa no painel administrativo.
 */
export const emailTemplates = mysqlTable("emailTemplates", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  audience: mysqlEnum("audience", ["customer", "affiliate", "recovery"]).notNull(),
  subjectTemplate: text("subjectTemplate").notNull(),
  introTemplate: text("introTemplate").notNull(),
  messageTemplate: text("messageTemplate").notNull(),
  ctaLabel: varchar("ctaLabel", { length: 80 }).notNull(),
  promptTemplate: text("promptTemplate"),
  htmlTemplate: text("htmlTemplate"),
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = typeof emailTemplates.$inferInsert;

export const emailDeliveryEvents = mysqlTable("emailDeliveryEvents", {
  id: int("id").autoincrement().primaryKey(),
  eventKey: varchar("eventKey", { length: 180 }).notNull().unique(),
  orderId: int("orderId"),
  eventType: mysqlEnum("eventType", ["order_update", "pending_recovery"]).notNull(),
  destination: varchar("destination", { length: 320 }).notNull(),
  status: mysqlEnum("status", ["queued", "sent", "failed"]).default("queued").notNull(),
  providerId: varchar("providerId", { length: 255 }),
  errorMessage: text("errorMessage"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  orderTypeIdx: index("emailDeliveryEvents_order_type_idx").on(table.orderId, table.eventType),
}));

export type EmailDeliveryEvent = typeof emailDeliveryEvents.$inferSelect;
export type InsertEmailDeliveryEvent = typeof emailDeliveryEvents.$inferInsert;

export type AffiliateWithdrawal = typeof affiliateWithdrawals.$inferSelect;
export type InsertAffiliateWithdrawal = typeof affiliateWithdrawals.$inferInsert;

/**
 * Notifications table for order notifications
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  userId: int("userId"),
  type: mysqlEnum("type", ["order_created", "order_paid", "order_processing", "order_completed", "order_cancelled"]).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  isRead: int("isRead", { unsigned: true }).default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * User Game Data table for storing game information
 */
export const userGameData = mysqlTable("userGameData", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  gameType: varchar("gameType", { length: 100 }).notNull(), // Free Fire, Delta Force, etc
  gameId: varchar("gameId", { length: 100 }).notNull(),
  gameNickname: varchar("gameNickname", { length: 100 }),
  isDefault: int("isDefault", { unsigned: true }).default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserGameData = typeof userGameData.$inferSelect;
export type InsertUserGameData = typeof userGameData.$inferInsert;

/**
 * Free Fire IDs table for storing saved Free Fire player IDs and nicknames
 */
export const freeFireIds = mysqlTable("freeFireIds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  playerId: varchar("playerId", { length: 100 }).notNull(),
  playerNickname: varchar("playerNickname", { length: 100 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FreeFireId = typeof freeFireIds.$inferSelect;
export type InsertFreeFireId = typeof freeFireIds.$inferInsert;


/**
 * API Configurations table for storing API credentials
 */
export const apiConfigurations = mysqlTable("apiConfigurations", {
  id: int("id").autoincrement().primaryKey(),
  provider: varchar("provider", { length: 100 }).notNull().unique(), // whatsapp, stripe, etc
  accountId: text("accountId"),
  phoneNumberId: text("phoneNumberId"),
  accessToken: text("accessToken"),
  apiKey: text("apiKey"),
  apiSecret: text("apiSecret"),
  webhookUrl: text("webhookUrl"),
  isActive: int("isActive", { unsigned: true }).default(0).notNull(),
  createdAt: timestamp("createdAt"),
  updatedAt: timestamp("updatedAt"),
});

export type ApiConfiguration = typeof apiConfigurations.$inferSelect;
export type InsertApiConfiguration = typeof apiConfigurations.$inferInsert;

/**
 * Reviews table for product reviews
 */
export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  userId: int("userId"),
  rating: int("rating").notNull(), // 1-5 stars
  title: varchar("title", { length: 200 }),
  comment: text("comment"),
  isVerified: int("isVerified", { unsigned: true }).default(0).notNull(),
  helpful: int("helpful").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;

/**
 * Blog posts table
 */
export const blogPosts = mysqlTable("blogPosts", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 300 }).notNull(),
  slug: varchar("slug", { length: 300 }).notNull().unique(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  imageUrl: text("imageUrl"),
  videoUrl: text("videoUrl"),
  category: varchar("category", { length: 100 }),
  author: varchar("author", { length: 100 }).default("Morásio Digital").notNull(),
  authorAvatarUrl: text("authorAvatarUrl"),
  authorUserId: int("authorUserId"),
  authorEmail: varchar("authorEmail", { length: 320 }),
  isPublished: int("isPublished", { unsigned: true }).default(1).notNull(),
  viewCount: int("viewCount").default(0).notNull(),
  likeCount: int("likeCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type BlogPost = typeof blogPosts.$inferSelect & { excerpt: string | null };
export type InsertBlogPost = typeof blogPosts.$inferInsert & { excerpt?: string | null };

/**
 * Banners table for homepage carousel
 */
export const banners = mysqlTable("banners", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  imageUrl: text("imageUrl").notNull(),
  linkUrl: text("linkUrl"),
  description: text("description"),
  order: int("order").default(0).notNull(),
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Banner = typeof banners.$inferSelect;
export type InsertBanner = typeof banners.$inferInsert;

/**
 * Popups table for announcement popups
 */
export const popups = mysqlTable("popups", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  imageUrl: text("imageUrl").notNull(),
  linkUrl: text("linkUrl"),
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Popup = typeof popups.$inferSelect;
export type InsertPopup = typeof popups.$inferInsert;

/**
 * Comments table for blog posts
 */
export const blogComments = mysqlTable("blogComments", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  authorName: varchar("authorName", { length: 100 }).notNull(),
  authorEmail: varchar("authorEmail", { length: 320 }).notNull(),
  content: text("content").notNull(),
  isApproved: int("isApproved", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type BlogComment = typeof blogComments.$inferSelect;
export type InsertBlogComment = typeof blogComments.$inferInsert;

/**
 * Newsletter subscribers table
 */
export const newsletterSubscribers = mysqlTable("newsletterSubscribers", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 100 }),
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type InsertNewsletterSubscriber = typeof newsletterSubscribers.$inferInsert;

/**
 * Comment replies table for blog comment responses
 */
export const blogCommentReplies = mysqlTable("blogCommentReplies", {
  id: int("id").autoincrement().primaryKey(),
  commentId: int("commentId").notNull(),
  authorName: varchar("authorName", { length: 100 }).notNull(),
  authorEmail: varchar("authorEmail", { length: 320 }).notNull(),
  content: text("content").notNull(),
  isApproved: int("isApproved", { unsigned: true }).default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type BlogCommentReply = typeof blogCommentReplies.$inferSelect;
export type InsertBlogCommentReply = typeof blogCommentReplies.$inferInsert;

/**
 * Comment reactions table for likes/reactions on comments and replies
 */
export const blogCommentReactions = mysqlTable("blogCommentReactions", {
  id: int("id").autoincrement().primaryKey(),
  commentId: int("commentId"),
  replyId: int("replyId").notNull().default(0), // 0 significa que é uma reação a comentário, não a resposta
  reactionType: varchar("reactionType", { length: 50 }).notNull(), // 'like', 'love', 'haha', 'wow', 'sad'
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type BlogCommentReaction = typeof blogCommentReactions.$inferSelect;
export type InsertBlogCommentReaction = typeof blogCommentReactions.$inferInsert;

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
 * Manual Leads table for marketing data collected from CSV/TXT imports or manual entry
 */
export const manualLeads = mysqlTable("manualLeads", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  emailMarketingPermission: mysqlEnum("emailMarketingPermission", ["subscribed", "permission_required"]).default("permission_required").notNull(),
  whatsappMarketingPermission: mysqlEnum("whatsappMarketingPermission", ["subscribed", "permission_required"]).default("permission_required").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ManualLead = typeof manualLeads.$inferSelect;
export type InsertManualLead = typeof manualLeads.$inferInsert;

/**
 * Social Links table for footer configuration
 */
export const socialLinks = mysqlTable("socialLinks", {
  id: int("id").autoincrement().primaryKey(),
  platform: varchar("platform", { length: 50 }).notNull().unique(),
  url: text("url").notNull(),
  order: int("order").default(0).notNull(),
  isActive: int("isActive").default(1).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SocialLink = typeof socialLinks.$inferSelect;
export type InsertSocialLink = typeof socialLinks.$inferInsert;

/**
 * Product Variants table for dynamic products (e.g., Free Fire 100/310/520 Diamonds)
 * Each variant belongs to a parent product and overrides price, name, SKU and description.
 */
export const productVariants = mysqlTable("productVariants", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  name: varchar("name", { length: 200 }).notNull(),       // e.g. "100 Diamantes"
  sku: varchar("sku", { length: 100 }),                   // optional SKU / code
  price: int("price").notNull(),                           // price in Kwanzas (cents)
  originalPrice: int("originalPrice"),                     // original price for discounts
  description: text("description"),                        // optional variant description
  isActive: int("isActive", { unsigned: true }).default(1).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),        // display order
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  productIdIdx: index("pv_productId_idx").on(table.productId),
}));

export type ProductVariant = typeof productVariants.$inferSelect;
export type InsertProductVariant = typeof productVariants.$inferInsert;

/** Produtos guardados pelo cliente para reencontro rápido no catálogo. */
export const productFavorites = mysqlTable("productFavorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("productFavorites_userId_idx").on(table.userId),
  productIdIdx: index("productFavorites_productId_idx").on(table.productId),
  userProductUnique: uniqueIndex("productFavorites_user_product_unique").on(table.userId, table.productId),
}));

export type ProductFavorite = typeof productFavorites.$inferSelect;
export type InsertProductFavorite = typeof productFavorites.$inferInsert;
