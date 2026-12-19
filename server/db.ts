import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertUser, passwordResetTokens, users } from "../drizzle/schema";
import { ENV } from './_core/env';
import { eq, sql, desc, and, gte, isNull } from "drizzle-orm";
import { buildMysqlPoolOptions } from "./mysqlConnection";

let _db: ReturnType<typeof drizzle> | null = null;
export let pool: mysql.Pool | null = null;
let commerceSchemaChecked: Promise<void> | null = null;

/**
 * Verifica a presença dos recursos comerciais sem executar DDL durante uma
 * requisição. Migrações pertencem ao processo de deploy ou ao SQL manual:
 * uma incompatibilidade de sintaxe do TiDB nunca deve ocultar o catálogo.
 */
async function verifyCommerceSchema() {
  if (!pool) return;

  try {
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT TABLE_NAME, COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'orders'
         AND COLUMN_NAME IN ('paymentReference', 'proofFileName', 'proofMimeType', 'proofUploadedAt')`
    );
    const foundColumns = new Set(rows.map((row) => row.COLUMN_NAME));
    const requiredColumns = ['paymentReference', 'proofFileName', 'proofMimeType', 'proofUploadedAt'];
    const missingColumns = requiredColumns.filter((column) => !foundColumns.has(column));

    const [favoriteTables] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productFavorites'`
    );

    if (missingColumns.length || favoriteTables.length === 0) {
      console.warn(
        `[Database] Migração comercial pendente. Colunas ausentes: ${missingColumns.join(', ') || 'nenhuma'}; productFavorites: ${favoriteTables.length ? 'ok' : 'ausente'}. Execute a migração SQL manual.`
      );
    }
  } catch (error) {
    // Diagnóstico não pode interromper leitura de produtos, categorias ou pedidos antigos.
    console.warn('[Database] Não foi possível verificar a migração comercial:', error);
  }
}

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      // Usar connection pooling para evitar a criação constante de novas conexões
      if (!pool) {
        pool = mysql.createPool(buildMysqlPoolOptions(process.env.DATABASE_URL));
      }
      _db = drizzle(pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  if (_db && !commerceSchemaChecked) {
    commerceSchemaChecked = verifyCommerceSchema();
  }
  if (commerceSchemaChecked) await commerceSchemaChecked;
  return _db;
}

export async function updatePoints(userId: number, points: number, tx?: any) {
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  const { users } = await import("../drizzle/schema");
  
  return db.update(users).set({ points: sql`${users.points} + ${points}` }).where(eq(users.id, userId));
}

/**
 * Debita pontos de forma atômica. A condição no UPDATE impede saldo negativo
 * mesmo quando duas compras são confirmadas ao mesmo tempo.
 */
export async function debitPointsIfSufficient(userId: number, points: number, tx?: any) {
  if (!Number.isInteger(points) || points <= 0) throw new Error("Quantidade de pontos inválida.");
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  const { users } = await import("../drizzle/schema");
  const result = await db.update(users)
    .set({ points: sql`${users.points} - ${points}` })
    .where(and(eq(users.id, userId), gte(users.points, points)));

  if ((result as any)?.affectedRows !== 1) {
    throw new Error("Saldo de pontos insuficiente ou utilizador não encontrado.");
  }
  return result;
}

/**
 * Debita saldo afiliado em centavos de forma atômica. A condição no UPDATE
 * impede saldo negativo em compras concorrentes.
 */
export async function debitAffiliateBalanceIfSufficient(userId: number, amount: number, tx?: any) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("Valor de saldo afiliado inválido.");
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  const { users } = await import("../drizzle/schema");
  const result = await db.update(users)
    .set({ affiliateBalance: sql`${users.affiliateBalance} - ${amount}` })
    .where(and(eq(users.id, userId), gte(users.affiliateBalance, amount)));

  if ((result as any)?.affectedRows !== 1) {
    throw new Error("Saldo afiliado insuficiente ou utilizador não encontrado.");
  }
  return result;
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

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createPasswordResetToken(data: { userId: number; email: string; tokenHash: string; expiresAt: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Base de dados indisponível");
  await db.insert(passwordResetTokens).values({ ...data, attempts: 0 });
}

export async function getLatestPasswordResetTokenForUser(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(passwordResetTokens)
    .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)))
    .orderBy(desc(passwordResetTokens.createdAt))
    .limit(1);
  return result[0];
}

export async function getPasswordResetTokenByHash(tokenHash: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1);
  return result[0];
}

export async function incrementPasswordResetTokenAttempts(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de dados indisponível");
  await db.update(passwordResetTokens)
    .set({ attempts: sql`${passwordResetTokens.attempts} + 1` })
    .where(eq(passwordResetTokens.id, id));
}

export async function consumePasswordResetToken(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de dados indisponível");
  const result = await db.update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.id, id), isNull(passwordResetTokens.usedAt)));
  return result;
}

export async function invalidatePasswordResetTokensForUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Base de dados indisponível");
  await db.update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { categories } = await import("../drizzle/schema");
  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  const { categories } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  return db.select().from(categories).where(eq(categories.isActive, 1));
}

export async function getAllProducts(filters?: { categoryId?: number; isFeatured?: number; isActive?: number }) {
  const db = await getDb();
  if (!db) return [];
  const { products } = await import("../drizzle/schema");
  const { and, eq } = await import("drizzle-orm");
  
  let conditions = [];
  if (filters?.categoryId) conditions.push(eq(products.categoryId, filters.categoryId));
  if (filters?.isFeatured !== undefined) conditions.push(eq(products.isFeatured, filters.isFeatured));
  if (filters?.isActive !== undefined) conditions.push(eq(products.isActive, filters.isActive));
  
  return db.select().from(products).where(conditions.length > 0 ? and(...conditions) : undefined);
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
export async function createOrder(order: any, tx?: any) {
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  const { orders } = await import("../drizzle/schema");
  const result = await db.insert(orders).values(order);
  return result;
}

export async function getOrderByNumber(orderNumber: string, tx?: any) {
  const db = tx || await getDb();
  if (!db) return undefined;
  const { orders } = await import("../drizzle/schema");
  const result = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllOrders() {
  const db = await getDb();
  if (!db) return [];
  const { orders } = await import("../drizzle/schema");
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function getOrderWithItems(orderId: number) {
  const db = await getDb();
  if (!db) return null;
  const { orders, orderItems, products } = await import("../drizzle/schema");
  
  const order = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (order.length === 0) return null;
  
  // O e-mail e a fatura precisam da imagem atual do produto. O item do pedido
  // preserva preço/nome históricos; a imagem é obtida do catálogo pelo productId.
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
    createdAt: orderItems.createdAt,
    updatedAt: orderItems.updatedAt,
    productImage: products.imageUrl,
    productSubtype: products.productSubtype,
    categoryType: products.categoryType,
  })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId));
  
  // SOLUÇÃO DEFINITIVA CONTRA ITEM FANTASMA:
  // Em vez de apenas remover campos, criamos um objeto novo contendo APENAS os campos 
  // oficiais da tabela orders. Qualquer campo extra/legado que venha do banco de dados
  // (como playerId, productName, etc) será TOTALMENTE IGNORADO.
  const rawOrder = order[0] as any;
  const cleanOrder = {
    id: rawOrder.id,
    orderNumber: rawOrder.orderNumber,
    userId: rawOrder.userId,
    customerName: rawOrder.customerName,
    customerEmail: rawOrder.customerEmail,
    customerPhone: rawOrder.customerPhone,
    totalAmount: rawOrder.totalAmount,
    paymentMethod: rawOrder.paymentMethod,
    status: rawOrder.status,
    paymentReference: rawOrder.paymentReference,
    proofUrl: rawOrder.proofUrl,
    proofFileKey: rawOrder.proofFileKey,
    proofFileName: rawOrder.proofFileName,
    proofMimeType: rawOrder.proofMimeType,
    proofUploadedAt: rawOrder.proofUploadedAt,
    notes: rawOrder.notes,
    adminNotes: rawOrder.adminNotes,
    affiliateCode: rawOrder.affiliateCode,
    pointsUsed: rawOrder.pointsUsed || 0,
    affiliateBalanceUsed: rawOrder.affiliateBalanceUsed || 0,
    pointsAwarded: rawOrder.pointsAwarded || 0,
    benefitsReverted: rawOrder.benefitsReverted || 0,
    deliveryAddress: rawOrder.deliveryAddress,
    shippingCost: rawOrder.shippingCost,
    deliveryDate: rawOrder.deliveryDate,
    createdAt: rawOrder.createdAt,
    updatedAt: rawOrder.updatedAt,
  };

  return {
    ...cleanOrder,
    items,
  };
}

export async function getOrderByNumberWithItems(orderNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const { orders, orderItems, products } = await import("../drizzle/schema");
  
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
    productSubtype: products.productSubtype,
    categoryType: products.categoryType,
  })
  .from(orderItems)
  .leftJoin(products, eq(orderItems.productId, products.id))
  .where(eq(orderItems.orderId, order[0].id));
  
  // SOLUÇÃO DEFINITIVA CONTRA ITEM FANTASMA:
  // Mapeamento explícito de campos permitidos da tabela orders.
  const rawOrder = order[0] as any;
  const cleanOrder = {
    id: rawOrder.id,
    orderNumber: rawOrder.orderNumber,
    userId: rawOrder.userId,
    customerName: rawOrder.customerName,
    customerEmail: rawOrder.customerEmail,
    customerPhone: rawOrder.customerPhone,
    totalAmount: rawOrder.totalAmount,
    paymentMethod: rawOrder.paymentMethod,
    status: rawOrder.status,
    paymentReference: rawOrder.paymentReference,
    proofUrl: rawOrder.proofUrl,
    proofFileKey: rawOrder.proofFileKey,
    proofFileName: rawOrder.proofFileName,
    proofMimeType: rawOrder.proofMimeType,
    proofUploadedAt: rawOrder.proofUploadedAt,
    notes: rawOrder.notes,
    adminNotes: rawOrder.adminNotes,
    affiliateCode: rawOrder.affiliateCode,
    pointsUsed: rawOrder.pointsUsed || 0,
    affiliateBalanceUsed: rawOrder.affiliateBalanceUsed || 0,
    pointsAwarded: rawOrder.pointsAwarded || 0,
    benefitsReverted: rawOrder.benefitsReverted || 0,
    deliveryAddress: rawOrder.deliveryAddress,
    shippingCost: rawOrder.shippingCost,
    deliveryDate: rawOrder.deliveryDate,
    createdAt: rawOrder.createdAt,
    updatedAt: rawOrder.updatedAt,
  };

  return {
    ...cleanOrder,
    items,
  };
}

export async function updateOrderStatus(orderId: number, status: string, adminNotes?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orders } = await import("../drizzle/schema");
  const updateData: any = { status };
  if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
  return db.update(orders).set(updateData).where(eq(orders.id, orderId));
}

export async function attachPaymentProof(orderId: number, proof: { url: string; fileKey: string; fileName: string; mimeType: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { orders } = await import("../drizzle/schema");
  return db.update(orders).set({
    proofUrl: proof.url,
    proofFileKey: proof.fileKey,
    proofFileName: proof.fileName,
    proofMimeType: proof.mimeType,
    proofUploadedAt: new Date(),
    status: "paid",
  }).where(eq(orders.id, orderId));
}

export async function createUser(userData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (!userData.affiliateCode && userData.firstName) {
    const firstName = userData.firstName.toUpperCase().replace(/\s/g, "").slice(0, 36) || "AFILIADO";
    let attempt = 0;
    let affiliateCode = "";
    let uniqueCodeFound = false;
    do {
      const suffix = Math.floor(100000 + Math.random() * 900000).toString();
      affiliateCode = `MD${firstName}${suffix}`.slice(0, 50);
      const existingCode = await db.select({ id: users.id }).from(users).where(eq(users.affiliateCode, affiliateCode)).limit(1);
      if (existingCode.length === 0) {
        uniqueCodeFound = true;
        break;
      }
      attempt += 1;
    } while (attempt < 10);

    if (!uniqueCodeFound) throw new Error("Não foi possível gerar um código de afiliado único.");
    userData.affiliateCode = affiliateCode;
  }
  
  const result = await db.insert(users).values(userData);
  return result;
}

export async function updateUser(id: number, userData: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(users).set(userData).where(eq(users.id, id));
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users);
}

export async function getUserByAffiliateCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;
  const normalizedCode = code.trim().replace(/\s+/g, "").toUpperCase();
  const result = await db.select().from(users).where(eq(users.affiliateCode, normalizedCode)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateAffiliateBalance(userId: number, amount: number, tx?: any) {
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(users).set({ affiliateBalance: sql`${users.affiliateBalance} + ${amount}` }).where(eq(users.id, userId));
}

// Affiliate Helpers
export async function getAffiliateCommissions(affiliateId: number) {
  const db = await getDb();
  if (!db) return [];
  const { affiliateCommissions } = await import("../drizzle/schema");
  return db.select().from(affiliateCommissions).where(eq(affiliateCommissions.affiliateId, affiliateId)).orderBy(desc(affiliateCommissions.createdAt));
}

export async function getAffiliateWithdrawals(affiliateId: number) {
  const db = await getDb();
  if (!db) return [];
  const { affiliateWithdrawals } = await import("../drizzle/schema");
  return db.select().from(affiliateWithdrawals).where(eq(affiliateWithdrawals.affiliateId, affiliateId)).orderBy(desc(affiliateWithdrawals.createdAt));
}

export async function createAffiliateWithdrawal(withdrawal: any, tx?: any) {
  const db = tx || await getDb();
  if (!db) throw new Error("Database not available");
  const { affiliateWithdrawals } = await import("../drizzle/schema");
  return db.insert(affiliateWithdrawals).values(withdrawal);
}

// User Game Data
export async function getUserGameData(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { userGameData } = await import("../drizzle/schema");
  return db.select().from(userGameData).where(eq(userGameData.userId, userId));
}

export async function createUserGameData(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  return db.insert(userGameData).values(data);
}

export async function updateUserGameData(id: number, userId: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  return db.update(userGameData).set(data).where(and(eq(userGameData.id, id), eq(userGameData.userId, userId)));
}

export async function deleteUserGameData(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  return db.delete(userGameData).where(and(eq(userGameData.id, id), eq(userGameData.userId, userId)));
}

// User Orders
export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { orders, orderItems } = await import("../drizzle/schema");
  const { inArray } = await import("drizzle-orm");
  
  const userOrders = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  if (userOrders.length === 0) return [];

  const orderIds = userOrders.map(o => o.id);
  
  // Otimização: Buscar todos os itens de uma vez só em vez de um por um
  const allItems = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
  
  // Agrupar itens por pedido
  const itemsByOrderId = allItems.reduce((acc, item) => {
    if (!acc[item.orderId]) acc[item.orderId] = [];
    acc[item.orderId].push(item);
    return acc;
  }, {} as Record<number, any[]>);

  return userOrders.map(order => {
    const rawOrder = order as any;
    return {
      id: rawOrder.id,
      orderNumber: rawOrder.orderNumber,
      userId: rawOrder.userId,
      customerName: rawOrder.customerName,
      customerEmail: rawOrder.customerEmail,
      customerPhone: rawOrder.customerPhone,
      totalAmount: rawOrder.totalAmount,
      paymentMethod: rawOrder.paymentMethod,
      status: rawOrder.status,
      proofUrl: rawOrder.proofUrl,
      proofFileKey: rawOrder.proofFileKey,
      notes: rawOrder.notes,
      adminNotes: rawOrder.adminNotes,
      affiliateCode: rawOrder.affiliateCode,
      pointsUsed: rawOrder.pointsUsed || 0,
      affiliateBalanceUsed: rawOrder.affiliateBalanceUsed || 0,
      pointsAwarded: rawOrder.pointsAwarded || 0,
      benefitsReverted: rawOrder.benefitsReverted || 0,
      deliveryAddress: rawOrder.deliveryAddress,
      shippingCost: rawOrder.shippingCost,
      deliveryDate: rawOrder.deliveryDate,
      createdAt: rawOrder.createdAt,
      updatedAt: rawOrder.updatedAt,
      items: itemsByOrderId[order.id] || [],
    };
  });
}

// Favoritos de produtos
export async function getUserFavoriteProductIds(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { productFavorites } = await import("../drizzle/schema");
  const rows = await db.select({ productId: productFavorites.productId }).from(productFavorites).where(eq(productFavorites.userId, userId));
  return rows.map((row) => row.productId);
}

export async function addProductFavorite(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { productFavorites } = await import("../drizzle/schema");
  return db.insert(productFavorites).values({ userId, productId }).onDuplicateKeyUpdate({ set: { userId } });
}

export async function removeProductFavorite(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { productFavorites } = await import("../drizzle/schema");
  return db.delete(productFavorites).where(and(eq(productFavorites.userId, userId), eq(productFavorites.productId, productId)));
}

export async function getUserFavoriteProducts(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const { productFavorites, products } = await import("../drizzle/schema");
  return db.select({
    id: products.id,
    categoryId: products.categoryId,
    name: products.name,
    slug: products.slug,
    description: products.description,
    shortDescription: products.shortDescription,
    imageUrl: products.imageUrl,
    price: products.price,
    originalPrice: products.originalPrice,
    bonus: products.bonus,
    isActive: products.isActive,
    isFeatured: products.isFeatured,
    salesCount: products.salesCount,
    createdAt: productFavorites.createdAt,
  }).from(productFavorites).innerJoin(products, eq(productFavorites.productId, products.id))
    .where(and(eq(productFavorites.userId, userId), eq(products.isActive, 1)))
    .orderBy(desc(productFavorites.createdAt));
}

// Order Items
export async function createOrderItem(item: any, tx?: any) {
  const db = tx || await getDb();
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

export async function getApiConfiguration(provider: string) {
  const db = await getDb();
  if (!db) return undefined;
  const { apiConfigurations } = await import("../drizzle/schema");
  const result = await db.select().from(apiConfigurations).where(eq(apiConfigurations.provider, provider)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertApiConfiguration(provider: string, data: { apiKey?: string, accessToken?: string, phoneNumberId?: string, accountId?: string, webhookUrl?: string, isActive?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { apiConfigurations } = await import("../drizzle/schema");

  const existingConfig = await getApiConfiguration(provider);

  if (existingConfig) {
    return db.update(apiConfigurations).set({ ...data, updatedAt: new Date() }).where(eq(apiConfigurations.provider, provider));
  } else {
    return db.insert(apiConfigurations).values({ provider, ...data, createdAt: new Date(), updatedAt: new Date() });
  }
}

export async function upsertSetting(key: string, value: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { settings } = await import("../drizzle/schema");
  
  return db.insert(settings)
    .values({ key, value })
    .onDuplicateKeyUpdate({ set: { value } });
}

export async function findOrCreateSocialUser(socialData: {
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  loginMethod: "google";
  socialId: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let user = await getUserByEmail(socialData.email);

  if (user) {
    if (!user.avatarUrl && socialData.avatarUrl) {
      await updateUser(user.id, { avatarUrl: socialData.avatarUrl });
    }
    if (user.loginMethod === "local" || !user.loginMethod) {
      await updateUser(user.id, { loginMethod: socialData.loginMethod });
    }
    return { user, created: false };
  }

  const openId = `${socialData.loginMethod}_${socialData.socialId}`;
  
  await createUser({
    openId,
    email: socialData.email,
    firstName: socialData.firstName,
    lastName: socialData.lastName,
    avatarUrl: socialData.avatarUrl,
    loginMethod: socialData.loginMethod,
    role: "user",
  });

  const createdUser = await getUserByOpenId(openId);
  if (!createdUser) throw new Error("Falha ao carregar a conta social recém-criada.");
  return { user: createdUser, created: true };
}

// Game IDs History
export async function getUserGameIds(userId: number, gameType?: string) {
  const db = await getDb();
  if (!db) return [];
  const { userGameData } = await import("../drizzle/schema");
  
  let query = db.select().from(userGameData).where(eq(userGameData.userId, userId));
  
  if (gameType) {
    query = db.select().from(userGameData).where(and(eq(userGameData.userId, userId), eq(userGameData.gameType, gameType)));
  }
  
  return query.orderBy(desc(userGameData.updatedAt));
}

export async function saveGameId(userId: number, gameType: string, gameId: string, gameNickname?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  
  const existing = await db.select().from(userGameData)
    .where(and(
      eq(userGameData.userId, userId), 
      eq(userGameData.gameType, gameType),
      eq(userGameData.gameId, gameId)
    ))
    .limit(1);
  
  if (existing.length > 0) {
    return db.update(userGameData)
      .set({ gameNickname: gameNickname || existing[0].gameNickname, updatedAt: new Date() })
      .where(eq(userGameData.id, existing[0].id));
  }
  
  return db.insert(userGameData).values({
    userId,
    gameType,
    gameId,
    gameNickname,
  });
}

export async function deleteGameId(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { userGameData } = await import("../drizzle/schema");
  return db.delete(userGameData).where(and(eq(userGameData.id, id), eq(userGameData.userId, userId)));
}

// Free Fire IDs (Legacy support)
export async function getUserFreeFireIds(userId: number) {
  return getUserGameIds(userId, "Free Fire");
}

export async function saveFreeFireId(userId: number, playerId: string, playerNickname: string) {
  return saveGameId(userId, "Free Fire", playerId, playerNickname);
}

export async function deleteFreeFireId(id: number, userId: number) {
  return deleteGameId(id, userId);
}

export async function getAllBlogComments() {
  const db = await getDb();
  if (!db) return [];
  const { blogComments } = await import("../drizzle/schema");
  return db.select().from(blogComments).orderBy(desc(blogComments.createdAt));
}

export async function getAllNewsletterSubscribers() {
  const db = await getDb();
  if (!db) return [];
  const { newsletterSubscribers } = await import("../drizzle/schema");
  return db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
}

export async function subscribeToNewsletter(email: string, name?: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { newsletterSubscribers } = await import("../drizzle/schema");
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name?.trim().slice(0, 100) || null;
  const existing = await db.select({
    id: newsletterSubscribers.id,
    isActive: newsletterSubscribers.isActive,
  }).from(newsletterSubscribers).where(eq(newsletterSubscribers.email, normalizedEmail)).limit(1);

  if (existing.length > 0) {
    const wasActive = existing[0].isActive === 1;
    await db.update(newsletterSubscribers).set({
      isActive: 1,
      ...(normalizedName ? { name: normalizedName } : {}),
      updatedAt: new Date(),
    }).where(eq(newsletterSubscribers.id, existing[0].id));
    return {
      created: false,
      reactivated: !wasActive,
      alreadyActive: wasActive,
      id: existing[0].id,
      email: normalizedEmail,
    };
  }

  const inserted = await db.insert(newsletterSubscribers).values({
    email: normalizedEmail,
    name: normalizedName,
    isActive: 1,
  });
  return {
    created: true,
    reactivated: false,
    alreadyActive: false,
    id: Number((inserted as any).insertId || 0),
    email: normalizedEmail,
  };
}

export async function getAllManualLeads() {
  const db = await getDb();
  if (!db) return [];
  const { manualLeads } = await import("../drizzle/schema");
  return db.select().from(manualLeads).orderBy(desc(manualLeads.createdAt));
}

export async function createManualLead(lead: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { manualLeads } = await import("../drizzle/schema");
  return db.insert(manualLeads).values(lead);
}

export async function bulkCreateManualLeads(leads: any[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { manualLeads } = await import("../drizzle/schema");
  if (leads.length === 0) return;
  return db.insert(manualLeads).values(leads);
}

export async function getActiveProducts() {
  const db = await getDb();
  if (!db) return [];
  const { products, categories } = await import("../drizzle/schema");
  const { eq } = await import("drizzle-orm");
  const allProducts = await db.select().from(products).where(eq(products.isActive, 1));
  const allCategories = await db.select().from(categories);
  const categoryMap = new Map(allCategories.map(c => [c.id, c.name]));
  return allProducts.map(p => ({
    ...p,
    categoryName: categoryMap.get(p.categoryId) || "Sem categoria",
  }));
}

export async function getActiveBanners() {
  const db = await getDb();
  if (!db) return [];
  const { banners } = await import("../drizzle/schema");
  const { eq, asc } = await import("drizzle-orm");
  return db.select().from(banners).where(eq(banners.isActive, 1)).orderBy(asc(banners.order));
}
