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

export function createRateLimitMiddleware({ enabled, maxRequests = 300, windowMs = 60_000 }: RateLimitOptions) {
  const clients = new Map<string, WindowCounter>();
  return (req: Request, res: Response, next: NextFunction) => {
    if (!enabled) return next();

    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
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
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((counter.resetAt - now) / 1000))));
      return res.status(429).json({ error: "Limite de requisições excedido. Tente novamente mais tarde." });
    }
    next();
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
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    res.setHeader("Permissions-Policy", "camera=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    if (_req.path?.startsWith("/api/")) res.setHeader("Cache-Control", "no-store");
    if (isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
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
