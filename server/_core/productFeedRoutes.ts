import type { Express, Request, Response } from "express";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { ENV } from "./env";
import { createChatGptProductFeedSnapshot } from "./productFeed";

const SESSION_COOKIE = "md_product_feed_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 5;
const FEED_PATH = "/feeds/chatgpt-products.jsonl.gz";

type SessionPayload = {
  username: string;
  expiresAt: number;
};

type LoginAttempt = {
  failures: number;
  resetAt: number;
};

const loginAttempts = new Map<string, LoginAttempt>();

function safeEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left, "utf8").digest();
  const rightHash = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftHash, rightHash);
}

function getSessionSecret(): string {
  return ENV.productFeedSessionSecret;
}

function createSessionToken(username: string): string {
  const payload: SessionPayload = {
    username,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");

  return encodedPayload + "." + signature;
}

function getCookie(req: Request, name: string): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }

  return undefined;
}

function hasValidSession(req: Request): boolean {
  if (!hasFeedCredentialsConfigured()) return false;

  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return false;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const encodedPayload = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  const expectedSignature = createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");

  if (!safeEqual(suppliedSignature, expectedSignature)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;

    return (
      payload.username === ENV.productFeedUsername &&
      typeof payload.expiresAt === "number" &&
      payload.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}

function hasFeedCredentialsConfigured(): boolean {
  return Boolean(
    ENV.productFeedUsername &&
    ENV.productFeedPassword &&
    ENV.productFeedSessionSecret.length >= 32
  );
}

function clientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getPublicBaseUrl(): string {
  return ENV.publicSiteUrl || "https://recargas.morasio.online";
}

function requireFeedSession(req: Request, res: Response, next: () => void): void {
  if (!hasValidSession(req)) {
    res.status(401).set("Cache-Control", "no-store").json({
      authenticated: false,
      error: "A sessão expirou. Inicia sessão novamente.",
    });
    return;
  }

  next();
}

export function registerProductFeedRoutes(app: Express): void {
  app.post("/api/product-feed/auth/login", (req, res) => {
    res.set("Cache-Control", "no-store");

    if (!hasFeedCredentialsConfigured()) {
      res.status(503).json({
        error: "O acesso ao gestor do feed ainda não está configurado no servidor.",
      });
      return;
    }

    const key = clientKey(req);
    const now = Date.now();
    const currentAttempt = loginAttempts.get(key);

    if (currentAttempt && currentAttempt.resetAt > now && currentAttempt.failures >= MAX_LOGIN_FAILURES) {
      res.status(429).json({
        error: "Demasiadas tentativas. Aguarda 15 minutos antes de tentar novamente.",
      });
      return;
    }

    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const validCredentials =
      safeEqual(username, ENV.productFeedUsername) &&
      safeEqual(password, ENV.productFeedPassword);

    if (!validCredentials) {
      const failures = currentAttempt && currentAttempt.resetAt > now
        ? currentAttempt.failures + 1
        : 1;

      loginAttempts.set(key, {
        failures,
        resetAt: now + LOGIN_WINDOW_MS,
      });

      res.status(401).json({ error: "Utilizador ou senha incorrectos." });
      return;
    }

    loginAttempts.delete(key);
    res.cookie(SESSION_COOKIE, createSessionToken(ENV.productFeedUsername), {
      httpOnly: true,
      secure: ENV.isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_TTL_MS,
    });

    res.status(200).json({ authenticated: true });
  });

  app.get("/api/product-feed/auth/session", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ authenticated: hasValidSession(req) });
  });

  app.post("/api/product-feed/auth/logout", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: ENV.isProduction,
      sameSite: "strict",
      path: "/",
    });
    res.json({ success: true });
  });

  app.get("/api/product-feed/status", requireFeedSession, async (req, res) => {
    res.set("Cache-Control", "no-store");

    try {
      const baseUrl = getPublicBaseUrl();
      const snapshot = await createChatGptProductFeedSnapshot(baseUrl);
      res.json({
        authenticated: true,
        feedUrl: new URL(FEED_PATH, baseUrl).toString(),
        valid: snapshot.errors.length === 0 && snapshot.recordCount > 0,
        marketSupportedByStandardFeed: ENV.productFeedMarketConfirmed,
        standardMarkets: ["US", "CA", "MX"],
        marketWarning: ENV.productFeedMarketConfirmed
          ? ""
          : "O catálogo está configurado para Angola (AO/AOA). A documentação estável da OpenAI indica que o formato partilhado actualmente representa US, CA e MX e que os uploads padrão usam US. Só deves marcar Angola como confirmada depois de a OpenAI confirmar por escrito que esse mercado e moeda estão activados para a tua conta.",
        productCount: snapshot.productCount,
        recordCount: snapshot.recordCount,
        skippedProducts: snapshot.skippedProducts,
        errors: snapshot.errors.slice(0, 30),
        generatedAt: snapshot.generatedAt,
        compressedSize: snapshot.compressedSize,
        format: "JSONL.GZ",
        currency: "AOA",
        storeCountry: "AO",
      });
    } catch (error) {
      console.error("[Product Feed] Falha ao validar catálogo:", error);
      res.status(503).json({
        authenticated: true,
        valid: false,
        error: "Não foi possível consultar o catálogo. Verifica a ligação à base de dados.",
      });
    }
  });

  // Este URL é público de propósito: o portal de comerciantes precisa de conseguir
  // descarregar o feed sem autenticação. A página de gestão, por outro lado, é privada.
  app.get(FEED_PATH, async (req, res) => {
    try {
      const baseUrl = getPublicBaseUrl();
      const snapshot = await createChatGptProductFeedSnapshot(baseUrl);

      if (!snapshot.buffer || snapshot.recordCount === 0) {
        res.status(503).set("Cache-Control", "no-store").json({
          error: "O feed está temporariamente indisponível ou contém dados que precisam de correcção.",
        });
        return;
      }

      const etag = '"' + createHash("sha256").update(snapshot.buffer).digest("hex") + '"';
      if (req.headers["if-none-match"] === etag) {
        res.status(304).end();
        return;
      }

      res.status(200);
      res.set({
        "Content-Type": "application/gzip",
        "Content-Disposition": 'inline; filename="md-recargas-chatgpt-products.jsonl.gz"',
        "Content-Length": String(snapshot.buffer.byteLength),
        "Cache-Control": "public, max-age=300, must-revalidate",
        ETag: etag,
        "Last-Modified": new Date(snapshot.generatedAt).toUTCString(),
        "X-Product-Feed-Records": String(snapshot.recordCount),
        "X-Product-Feed-Warnings": String(snapshot.errors.length),
      });
      res.send(snapshot.buffer);
    } catch (error) {
      console.error("[Product Feed] Falha ao servir feed público:", error);
      res.status(503).set("Cache-Control", "no-store").json({
        error: "Feed indisponível. Tenta novamente mais tarde.",
      });
    }
  });
}
