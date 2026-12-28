import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { customAlphabet } from "nanoid";
import { ENV } from "./env";

const TOKEN_TTL_SECONDS = 180 * 24 * 60 * 60;
const SHORT_CODE_SUFFIX = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 7);
const SHORT_CODE_PATTERN = /^(?!MD)[A-Za-z0-9]{7}$/i;
const LEGACY_TOKEN_VERSION = 1;
type LegacyTrackingTokenPayload = { v: number; orderId: number; orderNumber: string; exp: number };
let trackingTableReady: Promise<void> | null = null;

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
function hashToken(token: string, secret = ENV.orderTrackingTokenSecret): string {
  if (!secret) throw new Error("Configure ORDER_TRACKING_TOKEN_SECRET, APP_SECRET_KEY ou JWT_SECRET.");
  // HMAC evita que uma cópia isolada da base de dados permita enumerar códigos por força bruta.
  return createHmac("sha256", secret).update(token, "utf8").digest("hex");
}
export function hashOrderTrackingCode(token: string, secret: string): string {
  return hashToken(token, secret);
}
export function generateShortOrderTrackingCode(): string {
  let code = SHORT_CODE_SUFFIX();
  // Não permite confundir um código curto com referências antigas que começam por MD.
  while (code.slice(0, 2).toUpperCase() === "MD") code = SHORT_CODE_SUFFIX();
  return code;
}
export function isShortOrderTrackingToken(token: string | null | undefined): boolean {
  return typeof token === "string" && SHORT_CODE_PATTERN.test(token);
}

async function getTrackingPool() {
  const database = await import("../db");
  await database.getDb();
  const activePool = database.pool;
  if (!activePool) throw new Error("Base de dados indisponível para os links de acompanhamento.");
  if (!trackingTableReady) {
    trackingTableReady = activePool.query(`
      CREATE TABLE IF NOT EXISTS orderTrackingLinks (
        id INT NOT NULL AUTO_INCREMENT,
        orderId INT NOT NULL,
        tokenHash CHAR(64) NOT NULL,
        expiresAt TIMESTAMP NOT NULL,
        createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY orderTrackingLinks_tokenHash_uq (tokenHash),
        KEY orderTrackingLinks_orderId_idx (orderId),
        KEY orderTrackingLinks_expiresAt_idx (expiresAt)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `).then(() => undefined).catch((error) => { trackingTableReady = null; throw error; });
  }
  await trackingTableReady;
  return activePool;
}

/** Guarda apenas SHA-256; cada código fica válido durante 180 dias. */
export async function createOrderTrackingToken(orderId: number, orderNumber: string, ttlSeconds = TOKEN_TTL_SECONDS): Promise<string | null> {
  if (!Number.isInteger(orderId) || orderId <= 0 || !orderNumber.trim()) return null;
  try {
    const activePool = await getTrackingPool();
    const expiresAt = new Date(Date.now() + Math.max(60, ttlSeconds) * 1000);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const token = generateShortOrderTrackingCode();
      try {
        await activePool.execute(
          "INSERT INTO orderTrackingLinks (orderId, tokenHash, expiresAt) VALUES (?, ?, ?)",
          [orderId, hashToken(token), expiresAt],
        );
        return token;
      } catch (error: any) {
        if (error?.code === "ER_DUP_ENTRY") continue;
        throw error;
      }
    }
    throw new Error("Não foi possível gerar um código exclusivo de acompanhamento.");
  } catch (error) {
    console.error("[OrderTracking] Não foi possível emitir o código curto:", error);
    return null;
  }
}

/** Resolve o código sem exigir número de pedido ou telefone. */
export async function resolveOrderTrackingCode(token: string): Promise<number | null> {
  if (!isShortOrderTrackingToken(token)) return null;
  try {
    const activePool = await getTrackingPool();
    const [rows] = await activePool.execute(
      "SELECT orderId FROM orderTrackingLinks WHERE tokenHash = ? AND expiresAt > CURRENT_TIMESTAMP LIMIT 1",
      [hashToken(token)],
    );
    const record = (rows as Array<{ orderId: number }>)[0];
    return record ? Number(record.orderId) : null;
  } catch (error) {
    console.error("[OrderTracking] Falha ao resolver código de acompanhamento:", error);
    return null;
  }
}

function verifyLegacyOrderTrackingToken(token: string, orderId: number, orderNumber: string, secret = ENV.orderTrackingTokenSecret): boolean {
  if (!secret || token.length > 1024) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, suppliedSignature] = parts;
  const expectedSignature = sign(encodedPayload, secret);
  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as LegacyTrackingTokenPayload;
    return payload.v === LEGACY_TOKEN_VERSION && payload.orderId === orderId && payload.orderNumber === orderNumber
      && Number.isInteger(payload.exp) && payload.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

/** Mantém a compatibilidade com links antigos já enviados. */
export async function verifyOrderTrackingToken(token: string | undefined, orderId: number, orderNumber: string, secret = ENV.orderTrackingTokenSecret): Promise<boolean> {
  if (!token || token.length > 1024) return false;
  if (isShortOrderTrackingToken(token)) return (await resolveOrderTrackingCode(token)) === orderId;
  return verifyLegacyOrderTrackingToken(token, orderId, orderNumber, secret);
}

/** Emite tokens antigos apenas para testes de compatibilidade. */
export function createLegacyOrderTrackingToken(orderId: number, orderNumber: string, secret = ENV.orderTrackingTokenSecret, ttlSeconds = TOKEN_TTL_SECONDS): string | null {
  if (!secret || !Number.isInteger(orderId) || orderId <= 0 || !orderNumber.trim()) return null;
  const payload: LegacyTrackingTokenPayload = { v: LEGACY_TOKEN_VERSION, orderId, orderNumber, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${sign(encodedPayload, secret)}`;
}

export function buildOrderTrackingUrl(token?: string | null): string {
  const baseUrl = ENV.publicSiteUrl || "https://recargas.morasio.online";
  const path = isShortOrderTrackingToken(token) ? `/pedido/${encodeURIComponent(token)}` : "/acompanhar-pedido";
  return new URL(path, `${baseUrl.replace(/\/+$/, "")}/`).toString();
}
