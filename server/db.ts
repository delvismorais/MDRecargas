import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function updatePoints(userId: number, points: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { users } = await import("../drizzle/schema");
  const { eq, sql } = await import("drizzle-orm");
  
  return db.update(users).set({ points: sql`${users.points} + ${points}` }).where(eq(users.id, userId));
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Categories
export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  const { categories } = await import("../drizzle/schema");
  return db.select().from(categories).where(eq(categories.isActive, 1));
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { categories } = await import("../drizzle/schema");
  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Products
export async function getActiveProducts() {
  const db = await getDb();
  if (!db) return [];
  const { products, categories } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  
  return db.select({
    id: products.id,
    name: products.name,
    price: products.price,
    categoryName: categories.name,
  })
  .from(products)
  .leftJoin(categories, eq(products.categoryId, categories.id))
  .where(eq(products.isActive, 1));
}

export async function getAllProducts(filters?: { categoryId?: number; isActive?: number; isFeatured?: number }) {
  const db = await getDb();
  if (!db) return [];
  const { products } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  const conditions = [];
  if (filters?.categoryId !== undefined) conditions.push(eq(products.categoryId, filters.categoryId));
  if (filters?.isActive !== undefined) conditions.push(eq(products.isActive, filters.isActive));
  if (filters?.isFeatured !== undefined) conditions.push(eq(products.isFeatured, filters.isFeatured));
  
  if (conditions.length > 0) {
    return db.select().from(products).where(and(...conditions));
  }
  return db.select().from(products);
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { products } = await import("../drizzle/schema");
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { products } = await import("../drizzle/schema");
  const result = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Orders
export async function createOrder(order: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orders } = await import("../drizzle/schema");
  const result = await db.insert(orders).values(order);
  return result;
}

export async function getOrderByNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { orders } = await import("../drizzle/schema");
  const result = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllOrders() {
  const db = await getDb();
  if (!db) return [];
  const { orders } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function getOrderWithItems(orderId: number) {
  const db = await getDb();
  if (!db) return null;
  const { orders, orderItems } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  
  const order = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (order.length === 0) return null;
  
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  
  return {
    ...order[0],
    items,
  };
}

export async function getOrderByNumberWithItems(orderNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const { orders, orderItems, products } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  
  const order = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  if (order.length === 0) return null;
  
  const items = await db.select({
    id: orderItems.id,
    orderId: orderItems.orderId,
    productId: orderItems.productId,
    productName: orderItems.productName,
    productPrice: orderItems.productPrice,
    quantity: orderItems.quantity,
    gameName: orderItems.gameName,
    playerId: orderItems.playerId,
    playerNickname: orderItems.playerNickname,
    status: orderItems.status,
    productImage: products.imageUrl,
  })
  .from(orderItems)
  .leftJoin(products, eq(orderItems.productId, products.id))
  .where(eq(orderItems.orderId, order[0].id));
  
  return {
    ...order[0],
    items,
  };
}

export async function updateOrderStatus(orderId: number, status: string, adminNotes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orders } = await import("../drizzle/schema");
  const updateData: any = { status };
  if (adminNotes) updateData.adminNotes = adminNotes;
  return db.update(orders).set(updateData).where(eq(orders.id, orderId));
}

// Notifications
export async function createNotification(notification: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { notifications } = await import("../drizzle/schema");
  return db.insert(notifications).values(notification);
}

export async function getNotificationsByOrderId(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  const { notifications } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");
  return db.select().from(notifications).where(eq(notifications.orderId, orderId)).orderBy(desc(notifications.createdAt));
}

export async function getNotificationsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { notifications } = await import("../drizzle/schema");
  const { and, desc } = await import("drizzle-orm");
  return db.select().from(notifications).where(and(eq(notifications.userId, userId))).orderBy(desc(notifications.createdAt));
}

export async function markNotificationAsRead(notificationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { notifications } = await import("../drizzle/schema");
  return db.update(notifications).set({ isRead: 1 }).where(eq(notifications.id, notificationId));
}


// User Management
export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUser(userData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Geração automática de código de afiliado
  if (!userData.affiliateCode && userData.firstName) {
    const firstName = userData.firstName.toUpperCase().replace(/\s/g, '');
    // Número aleatório de 1 a 3 dígitos, começando do 7 (excluindo 1-6)
    // Para simplificar: um número entre 7 e 999
    const randomNum = Math.floor(Math.random() * (999 - 7 + 1)) + 7;
    userData.affiliateCode = `MD${firstName}${randomNum}`;
  }
  
  const result = await db.insert(users).values(userData);
  return result;
}

// Affiliate specific functions
export async function getUserByAffiliateCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { users } = await import("../drizzle/schema");
  const result = await db.select().from(users).where(eq(users.affiliateCode, code)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAffiliateCommissions(affiliateId: number) {
  const db = await getDb();
  if (!db) return [];
  const { affiliateCommissions } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");
  return db.select().from(affiliateCommissions).where(eq(affiliateCommissions.affiliateId, affiliateId)).orderBy(desc(affiliateCommissions.createdAt));
}

export async function getAffiliateWithdrawals(affiliateId: number) {
  const db = await getDb();
  if (!db) return [];
  const { affiliateWithdrawals } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");
  return db.select().from(affiliateWithdrawals).where(eq(affiliateWithdrawals.affiliateId, affiliateId)).orderBy(desc(affiliateWithdrawals.createdAt));
}

export async function createAffiliateWithdrawal(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { affiliateWithdrawals } = await import("../drizzle/schema");
  return db.insert(affiliateWithdrawals).values(data);
}

export async function updateAffiliateBalance(userId: number, amount: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { users } = await import("../drizzle/schema");
  const { sql } = await import("drizzle-orm");
  return db.update(users).set({ affiliateBalance: sql`${users.affiliateBalance} + ${amount}` }).where(eq(users.id, userId));
}

export async function updateUser(userId: number, updateData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Filter out undefined values to avoid empty SET clauses
  const filteredData = Object.fromEntries(
    Object.entries(updateData).filter(([_, value]) => value !== undefined)
  );
  
  // If no data to update, return early
  if (Object.keys(filteredData).length === 0) {
    return { success: true };
  }
  
  return db.update(users).set(filteredData).where(eq(users.id, userId));
}

// User Game Data
export async function getUserGameData(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { userGameData } = await import("../drizzle/schema");
  return db.select().from(userGameData).where(eq(userGameData.userId, userId));
}

export async function createUserGameData(gameData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  return db.insert(userGameData).values(gameData);
}

export async function updateUserGameData(gameDataId: number, updateData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  return db.update(userGameData).set(updateData).where(eq(userGameData.id, gameDataId));
}

export async function deleteUserGameData(gameDataId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  return db.delete(userGameData).where(eq(userGameData.id, gameDataId));
}

// User Orders
export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { orders, orderItems } = await import("../drizzle/schema");
  const { desc, eq } = await import("drizzle-orm");
  
  const userOrders = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  
  // Buscar itens para cada pedido
  const ordersWithItems = await Promise.all(
    userOrders.map(async (order) => {
      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      return {
        ...order,
        items,
      };
    })
  );
  
  return ordersWithItems;
}


// API Configurations
export async function getApiConfiguration(provider: string) {
  const db = await getDb();
  if (!db) return null;
  const { apiConfigurations } = await import("../drizzle/schema");
  const result = await db.select().from(apiConfigurations).where(eq(apiConfigurations.provider, provider)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllApiConfigurations() {
  const db = await getDb();
  if (!db) return [];
  const { apiConfigurations } = await import("../drizzle/schema");
  return db.select().from(apiConfigurations);
}

export async function createOrUpdateApiConfiguration(provider: string, config: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { apiConfigurations } = await import("../drizzle/schema");
  
  const existing = await getApiConfiguration(provider);
  if (existing) {
    return db.update(apiConfigurations).set({
      ...config,
      updatedAt: new Date(),
    }).where(eq(apiConfigurations.provider, provider));
  } else {
    return db.insert(apiConfigurations).values({
      provider,
      ...config,
    });
  }
}

export async function updateApiConfiguration(id: number, updateData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { apiConfigurations } = await import("../drizzle/schema");
  return db.update(apiConfigurations).set(updateData).where(eq(apiConfigurations.id, id));
}

// Banner helpers
export async function getAllBanners() {
  const db = await getDb();
  if (!db) return [];
  const { banners } = await import("../drizzle/schema");
  return db.select().from(banners).orderBy(banners.order);
}

export async function getActiveBanners() {
  const db = await getDb();
  if (!db) return [];
  const { banners } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  return db.select().from(banners).where(eq(banners.isActive, 1)).orderBy(banners.order);
}

export async function createBanner(banner: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { banners } = await import("../drizzle/schema");
  await db.insert(banners).values(banner);
}

export async function updateBanner(id: number, banner: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { banners } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  await db.update(banners).set(banner).where(eq(banners.id, id));
}

export async function deleteBanner(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { banners } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  await db.delete(banners).where(eq(banners.id, id));
}

// Category helpers

// Order Items
export async function createOrderItem(item: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orderItems } = await import("../drizzle/schema");
  return db.insert(orderItems).values(item);
}

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  const { orderItems } = await import("../drizzle/schema");
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export async function updateOrderItemStatus(itemId: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orderItems } = await import("../drizzle/schema");
  return db.update(orderItems).set({ status: status as any }).where(eq(orderItems.id, itemId));
}

export async function deleteOrder(orderId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orders, orderItems } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  
  // First delete order items due to foreign key constraints if any
  await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
  
  // Then delete the order
  return db.delete(orders).where(eq(orders.id, orderId));
}

export async function getSetting(key: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { settings } = await import("../drizzle/schema");
  const result = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return result.length > 0 ? result[0].value : undefined;
}

export async function upsertSetting(key: string, value: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { settings } = await import("../drizzle/schema");
  
  return db.insert(settings)
    .values({ key, value })
    .onDuplicateKeyUpdate({ set: { value } });
}


/**
 * Busca ou cria usuário a partir de dados de login social (Google/Facebook)
 * Retorna o usuário existente ou cria um novo
 */
export async function findOrCreateSocialUser(socialData: {
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  loginMethod: "google" | "facebook";
  socialId: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Tenta encontrar usuário por email
  let user = await getUserByEmail(socialData.email);

  if (user) {
    // Se usuário existe, atualiza dados se necessário
    if (!user.avatarUrl && socialData.avatarUrl) {
      await updateUser(user.id, { avatarUrl: socialData.avatarUrl });
    }
    // Atualiza loginMethod se ainda é local
    if (user.loginMethod === "local" || !user.loginMethod) {
      await updateUser(user.id, { loginMethod: socialData.loginMethod });
    }
    return user;
  }

  // Cria novo usuário se não existe
  const openId = `${socialData.loginMethod}_${socialData.socialId}`;
  
  // Gera código de afiliado
  const firstName = socialData.firstName.toUpperCase().replace(/\s/g, "");
  const randomNum = Math.floor(Math.random() * (999 - 7 + 1)) + 7;
  const affiliateCode = `MD${firstName}${randomNum}`;

  const newUser = await createUser({
    openId,
    email: socialData.email,
    firstName: socialData.firstName,
    lastName: socialData.lastName,
    avatarUrl: socialData.avatarUrl,
    loginMethod: socialData.loginMethod,
    role: "user",
    affiliateCode,
  });

  // Retorna o usuário criado
  return getUserByEmail(socialData.email);
}
