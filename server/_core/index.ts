import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerSitemapRoute } from "../sitemap";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { pool } from "../db";
import { verifyEmailService } from "./email";
import { ENV, validateSecurityEnvironment } from "./env";
import { runPendingOrderRecovery } from "./orderRecovery";
import { createCorsMiddleware, createRateLimitMiddleware, parseCorsAllowedOrigins, createSecurityHeadersMiddleware, createSuspiciousPathMiddleware } from "./httpSecurity";
import { registerProductFeedRoutes } from "./productFeedRoutes";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  validateSecurityEnvironment();
  if (ENV.rateLimitEnabled && (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN)) {
    console.warn(
      "[Security] Rate limit está em modo local. Configure UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN para partilhar limites entre instâncias."
    );
  }

  const app = express();
  app.set("trust proxy", ENV.trustProxyHops);
  app.disable("x-powered-by");
  app.use(createSecurityHeadersMiddleware(ENV.isProduction));
  app.use(createSuspiciousPathMiddleware());
  app.use(createCorsMiddleware(parseCorsAllowedOrigins(ENV.corsAllowedOrigins)));
  // Limites específicos para operações sensíveis, além do limite geral da API.
  app.use("/api/trpc/auth.login", createRateLimitMiddleware({ enabled: true, maxRequests: 30, windowMs: 15 * 60_000 }));
  app.use("/api/trpc/auth.register", createRateLimitMiddleware({ enabled: true, maxRequests: 20, windowMs: 15 * 60_000 }));
  app.use("/api/trpc/auth.requestPasswordReset", createRateLimitMiddleware({ enabled: true, maxRequests: 10, windowMs: 15 * 60_000 }));
  app.use("/api/trpc/orders.getByNumber", createRateLimitMiddleware({ enabled: true, maxRequests: 20, windowMs: 5 * 60_000 }));
  app.use("/api/trpc/orders.submitProof", createRateLimitMiddleware({ enabled: true, maxRequests: 8, windowMs: 10 * 60_000 }));
  app.use("/api/trpc/upload.uploadImage", createRateLimitMiddleware({ enabled: true, maxRequests: 20, windowMs: 10 * 60_000 }));
  app.use("/api/trpc", createRateLimitMiddleware({ enabled: ENV.rateLimitEnabled }));
  if (ENV.healthCheckEnabled) {
    const healthPath = ENV.healthCheckPath.startsWith("/") ? ENV.healthCheckPath : `/${ENV.healthCheckPath}`;
    app.get(healthPath, async (_req, res) => {
      try {
        const { getDb, pool } = await import("../db");
        const db = await getDb();
        if (!db || !pool) return res.status(503).json({ status: "unavailable" });
        await pool.query("SELECT 1");
        return res.status(200).json({ status: "ok" });
      } catch {
        return res.status(503).json({ status: "unavailable" });
      }
    });
  }
  app.use(express.static("public"));
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "12mb", extended: false, parameterLimit: 100 }));
  app.post("/api/internal/recovery/run", async (req, res) => {
    if (!ENV.recoveryCronSecret || req.get("x-recovery-secret") !== ENV.recoveryCronSecret) {
      return res.status(404).json({ error: "Not found" });
    }
    try {
      const result = await runPendingOrderRecovery(30);
      return res.json({ success: true, ...result });
    } catch (error) {
      console.error("[Recovery] erro no cron:", error);
      return res.status(500).json({ success: false, error: "Recovery failed" });
    }
  });

  // Gestor autenticado e Hosted URL público do feed de produtos.
  registerProductFeedRoutes(app);

  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  // Dynamic Sitemap
  registerSitemapRoute(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    // Não bloquear o arranque: apenas registrar o estado do SMTP.
    void verifyEmailService();
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log("Shutting down server...");
    server.close(async () => {
      if (pool) {
        console.log("Closing database pool...");
        await pool.end();
      }
      process.exit(0);
    });
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch(console.error);
