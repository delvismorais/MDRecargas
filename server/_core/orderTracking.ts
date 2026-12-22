import { createHmac, timingSafeEqual } from "node:crypto";
import { ENV } from "./env";

const SITE_URL = "https://recargas.morasio.online";
const TOKEN_VERSION = 1;
const TOKEN_TTL_SECONDS = 180 * 24 * 60 * 60;

type TrackingTokenPayload = {
  v: number;
  orderId: number;
  orderNumber: string;
  exp: number;
};

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/**
 * Emite um token assinado, sem telefone ou outros dados pessoais.
 * O token funciona como credencial de leitura do pedido durante 180 dias.
 */
export function createOrderTrackingToken(
  orderId: number,
  orderNumber: string,
  secret = ENV.orderTrackingTokenSecret,
  ttlSeconds = TOKEN_TTL_SECONDS,
): string | null {
  if (!secret || !Number.isInteger(orderId) || orderId <= 0 || !orderNumber.trim()) {
    return null;
  }

  const payload: TrackingTokenPayload = {
    v: TOKEN_VERSION,
    orderId,
    orderNumber,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${sign(encodedPayload, secret)}`;
}

/** Valida a assinatura, a validade e a correspondência exata com o pedido consultado. */
export function verifyOrderTrackingToken(
  token: string | undefined,
  orderId: number,
  orderNumber: string,
  secret?: string,
): boolean {
  if (!token || token.length > 1024) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encodedPayload, suppliedSignature] = parts;
  const supplied = Buffer.from(suppliedSignature);
  const verificationSecrets = secret
    ? [secret]
    : Array.from(new Set([ENV.orderTrackingTokenSecret, ENV.orderTrackingLegacyTokenSecret, ENV.cookieSecret].filter(Boolean)));

  const signatureIsValid = verificationSecrets.some((candidateSecret) => {
    const expected = Buffer.from(sign(encodedPayload, candidateSecret));
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  });

  if (!signatureIsValid) return false;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as TrackingTokenPayload;
    return payload.v === TOKEN_VERSION
      && payload.orderId === orderId
      && payload.orderNumber === orderNumber
      && Number.isInteger(payload.exp)
      && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function buildOrderTrackingUrl(orderNumber: string, token?: string | null): string {
  const url = new URL(`/pedido/${encodeURIComponent(orderNumber)}`, SITE_URL);
  if (token) url.searchParams.set("trackingToken", token);
  return url.toString();
}
