import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function parseCorsAllowedOrigins(raw: string): string[] {
  return Array.from(new Set(raw.split(",").map((entry) => entry.trim()).filter((entry) => {
    if (!entry) return false;
    try {
      const url = new URL(entry);
      return (url.protocol === "http:" || url.protocol === "https:") && url.origin === entry;
    } catch {
      return false;
    }
  })));
}

export function createCorsMiddleware(allowedOrigins: readonly string[]) {
  const allowlist = new Set(allowedOrigins);
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.get("origin");
    res.vary("Origin");
    if (origin && allowlist.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Max-Age", "600");
    }
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  };
}

interface RateLimitOptions {
  enabled: boolean;
  maxRequests?: number;
  windowMs?: number;
}

interface WindowCounter {
  count: number;
  resetAt: number;
}

const UPSTASH_RATE_LIMIT_SCRIPT = [
  "local key = KEYS[1]",
  "local now = tonumber(ARGV[1])",
  "local windowMs = tonumber(ARGV[2])",
  "local maxRequests = tonumber(ARGV[3])",
  "local requestId = ARGV[4]",
  "redis.call('ZREMRANGEBYSCORE', key, '-inf', now - windowMs)",
  "local count = redis.call('ZCARD', key)",
  "if count >= maxRequests then",
  "  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')",
  "  local resetAt = now + windowMs",
  "  if oldest[2] then resetAt = tonumber(oldest[2]) + windowMs end",
  "  return {0, 0, resetAt}",
  "end",
  "redis.call('ZADD', key, now, requestId)",
  "redis.call('PEXPIRE', key, windowMs)",
  "return {1, maxRequests - count - 1, now + windowMs}",
].join("\n");

function sendRateLimitResponse(res: Response, resetAt: number, now: number) {
  res.setHeader("Retry-After", String(Math.max(1, Math.ceil((resetAt - now) / 1000))));
  return res.status(429).json({
    error: "Limite de requisições excedido. Tente novamente mais tarde.",
  });
}

export function createRateLimitMiddleware({ enabled, maxRequests = 300, windowMs = 60_000 }: RateLimitOptions) {
  const clients = new Map<string, WindowCounter>();
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  let redisWarningLogged = false;

  const applyLocalLimit = (key: string, now: number, res: Response, next: NextFunction) => {
    let counter = clients.get(key);
    if (!counter || counter.resetAt <= now) {
      counter = { count: 0, resetAt: now + windowMs };
      clients.set(key, counter);
    }

    if (clients.size > 10_000) {
      for (const [clientKey, value] of Array.from(clients.entries())) {
        if (value.resetAt <= now || clients.size > 9_000) clients.delete(clientKey);
        if (clients.size <= 9_000) break;
      }
    }

    counter.count += 1;
    if (counter.count > maxRequests) {
      return sendRateLimitResponse(res, counter.resetAt, now);
    }
    return next();
  };

  return (req: Request, res: Response, next: NextFunction) => {
    if (!enabled) return next();

    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const route = (req.originalUrl || req.path || "/").split("?")[0];
    const localKey = `${route}:${clientIp}`;

    // Sem credenciais Redis, mantém o modo local para não bloquear o site.
    // Em produção, configurar Upstash para partilhar limites entre instâncias.
    if (!redisUrl || !redisToken) {
      return applyLocalLimit(localKey, now, res, next);
    }

    const redisKey = `mdrecargas:ratelimit:${encodeURIComponent(route)}:${maxRequests}:${windowMs}:${encodeURIComponent(clientIp)}`;
    const requestId = randomUUID();

    void fetch(redisUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        UPSTASH_RATE_LIMIT_SCRIPT,
        "1",
        redisKey,
        String(now),
        String(windowMs),
        String(maxRequests),
        requestId,
      ]),
      signal: AbortSignal.timeout(2500),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Upstash HTTP ${response.status}`);
        const payload = await response.json() as { result?: unknown };
        if (!Array.isArray(payload.result) || payload.result.length < 3) {
          throw new Error("Resposta inválida do serviço de rate limit.");
        }

        const allowed = Number(payload.result[0]) === 1;
        const resetAt = Number(payload.result[2]) || now + windowMs;
        if (!allowed) return sendRateLimitResponse(res, resetAt, now);
        return next();
      })
      .catch((error: unknown) => {
        if (!redisWarningLogged) {
          const errorName = error instanceof Error ? error.name : "UnknownError";
          console.error(
            "[Security] Upstash indisponível; fallback de rate limit local ativado.",
            { errorName }
          );
          redisWarningLogged = true;
        }
        return applyLocalLimit(localKey, Date.now(), res, next);
      });
  };
}


/**
 * Baseline HTTP hardening and cheap rejection of common scanner/probe paths.
 * This is not a substitute for input validation or safe process execution.
 */
export function createSecurityHeadersMiddleware(isProduction: boolean) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    if (_req.path?.startsWith("/api/")) res.setHeader("Cache-Control", "no-store");
    if (isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
      res.setHeader(
        "Content-Security-Policy",
        [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "frame-ancestors 'none'",
          "form-action 'self' https:",
          "script-src 'self' https://accounts.google.com https://analytics.ahrefs.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "img-src 'self' data: blob: https:",
          "connect-src 'self' https://accounts.google.com https://*.googleapis.com https://analytics.ahrefs.com",
          "frame-src https://accounts.google.com",
          "upgrade-insecure-requests",
        ].join("; ")
      );
    }
    next();
  };
}

const BLOCKED_PROBE_PATH = /(?:^|\/)(?:\.env(?:\.|$)|\.git(?:\/|$)|\.svn(?:\/|$)|wp-admin(?:\/|$)|wp-login\.php$|phpmyadmin(?:\/|$)|xmlrpc\.php$|\.well-known\/\.env)/i;
const BLOCKED_PATH_PAYLOAD = /(?:\.\.[/\\]|%2e%2e|\x00)/i;

export function createSuspiciousPathMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    let decodedPath = req.path;
    try {
      decodedPath = decodeURIComponent(req.path);
    } catch {
      return res.status(400).json({ error: "Invalid request path" });
    }
    if (BLOCKED_PROBE_PATH.test(decodedPath) || BLOCKED_PATH_PAYLOAD.test(decodedPath)) {
      return res.status(404).json({ error: "Not found" });
    }
    next();
  };
}
