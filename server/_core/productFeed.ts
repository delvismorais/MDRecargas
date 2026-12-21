import { asc, eq, inArray } from "drizzle-orm";
import { gzip as gzipCallback } from "node:zlib";
import { promisify } from "node:util";
import { products, categories, productVariants } from "../../drizzle/schema";
import {
  buildChatGptProductRecords,
  serializeChatGptProductJsonl,
  type ProductFeedProduct,
} from "../../client/src/lib/productExport";
import { getDb } from "../db";

const gzip = promisify(gzipCallback);

export type ChatGptProductFeedSnapshot = {
  buffer: Buffer | null;
  productCount: number;
  recordCount: number;
  skippedProducts: number;
  errors: string[];
  generatedAt: string;
  compressedSize: number;
};

/**
 * Gera o feed directamente a partir do catálogo activo.
 * O endpoint Hosted URL não depende de uma exportação manual nem de ficheiros locais.
 */
export async function createChatGptProductFeedSnapshot(
  baseUrl: string,
): Promise<ChatGptProductFeedSnapshot> {
  const generatedAt = new Date().toISOString();
  const db = await getDb();

  if (!db) {
    throw new Error("Base de dados indisponível.");
  }

  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, 1))
    .orderBy(asc(products.name), asc(products.id));

  if (activeProducts.length === 0) {
    return {
      buffer: null,
      productCount: 0,
      recordCount: 0,
      skippedProducts: 0,
      errors: ["Não existem produtos activos no catálogo."],
      generatedAt,
      compressedSize: 0,
    };
  }

  const productIds = activeProducts.map((product) => product.id);
  const [categoryRows, variantRows] = await Promise.all([
    db.select({ id: categories.id, name: categories.name }).from(categories),
    db
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        name: productVariants.name,
        sku: productVariants.sku,
        price: productVariants.price,
        originalPrice: productVariants.originalPrice,
        description: productVariants.description,
        isActive: productVariants.isActive,
        sortOrder: productVariants.sortOrder,
      })
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.productId), asc(productVariants.sortOrder), asc(productVariants.id)),
  ]);

  const categoryNameById = new Map(categoryRows.map((category) => [category.id, category.name] as const));
  const variantsByProductId = new Map<number, Array<(typeof variantRows)[number]>>();

  for (const variant of variantRows) {
    const current = variantsByProductId.get(variant.productId) ?? [];
    current.push(variant);
    variantsByProductId.set(variant.productId, current);
  }

  const feedProducts: ProductFeedProduct[] = activeProducts.map((product) => ({
    id: product.id,
    categoryId: product.categoryId,
    categoryName: categoryNameById.get(product.categoryId) ?? "",
    name: product.name,
    slug: product.slug,
    description: product.description,
    shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    price: product.price,
    originalPrice: product.originalPrice,
    additionalImages: product.additionalImages,
    isActive: product.isActive,
    isDynamic: product.isDynamic,
    variants: variantsByProductId.get(product.id) ?? [],
  }));

  const feed = buildChatGptProductRecords(feedProducts, baseUrl);

  if (feed.records.length === 0) {
    return {
      buffer: null,
      productCount: activeProducts.length,
      recordCount: 0,
      skippedProducts: feed.skippedProducts,
      errors: feed.errors.length > 0
        ? feed.errors
        : ["Não foi possível gerar registos válidos para o feed."],
      generatedAt,
      compressedSize: 0,
    };
  }

  // Publica os registos válidos mesmo quando alguns produtos precisam de correcção.
  // Um único produto incompleto não deve bloquear todo o catálogo.
  const jsonl = serializeChatGptProductJsonl(feed.records);
  const buffer = await gzip(Buffer.from(jsonl, "utf8"));

  return {
    buffer,
    productCount: activeProducts.length,
    recordCount: feed.records.length,
    skippedProducts: feed.skippedProducts,
    errors: [],
    generatedAt: new Date().toISOString(),
    compressedSize: buffer.byteLength,
  };
}
