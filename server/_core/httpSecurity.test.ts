import { describe, expect, it, vi } from "vitest";
import { createCorsMiddleware, createRateLimitMiddleware, parseCorsAllowedOrigins, createSecurityHeadersMiddleware, createSuspiciousPathMiddleware } from "./httpSecurity";

function makeResponse() {
  const res: any = {
    vary: vi.fn(),
    setHeader: vi.fn(),
    status: vi.fn(),
    end: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

describe("HTTP security middleware", () => {
  it("accepts only exact HTTP(S) origins and removes duplicates", () => {
    expect(parseCorsAllowedOrigins("https://recargas.morasio.online, https://recargas.morasio.online,*,https://other.test/path,ftp://bad.test"))
      .toEqual(["https://recargas.morasio.online"]);
  });

  it("adds credentialed CORS headers only to an allowlisted origin", () => {
    const req: any = { get: () => "https://recargas.morasio.online", method: "GET" };
    const res = makeResponse();
    const next = vi.fn();
    createCorsMiddleware(["https://recargas.morasio.online"])(req, res, next);
    expect(res.vary).toHaveBeenCalledWith("Origin");
    expect(res.setHeader).toHaveBeenCalledWith("Access-Control-Allow-Origin", "https://recargas.morasio.online");
    expect(res.setHeader).toHaveBeenCalledWith("Access-Control-Allow-Credentials", "true");
    expect(next).toHaveBeenCalledOnce();
  });

  it("answers preflight without granting an unlisted origin", () => {
    const req: any = { get: () => "https://attacker.test", method: "OPTIONS" };
    const res = makeResponse();
    const next = vi.fn();
    createCorsMiddleware(["https://recargas.morasio.online"])(req, res, next);
    expect(res.vary).toHaveBeenCalledWith("Origin");
    expect(res.setHeader).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
  });

  it("limits each IP when enabled and leaves requests unchanged when disabled", () => {
    const middleware = createRateLimitMiddleware({ enabled: true, maxRequests: 1, windowMs: 60_000 });
    const req: any = { ip: "192.0.2.10", socket: { remoteAddress: "192.0.2.10" } };
    const firstRes = makeResponse();
    const firstNext = vi.fn();
    middleware(req, firstRes, firstNext);
    expect(firstNext).toHaveBeenCalledOnce();

    const secondRes = makeResponse();
    const secondNext = vi.fn();
    middleware(req, secondRes, secondNext);
    expect(secondRes.status).toHaveBeenCalledWith(429);
    expect(secondRes.setHeader).toHaveBeenCalledWith("Retry-After", expect.any(String));
    expect(secondNext).not.toHaveBeenCalled();

    const disabledNext = vi.fn();
    createRateLimitMiddleware({ enabled: false, maxRequests: 1 })(req, makeResponse(), disabledNext);
    expect(disabledNext).toHaveBeenCalledOnce();
  });
});


describe("baseline security middleware", () => {
  it("sets security headers and HSTS in production", () => {
    const req: any = {};
    const res = makeResponse();
    const next = vi.fn();
    createSecurityHeadersMiddleware(true)(req, res, next);
    expect(res.setHeader).toHaveBeenCalledWith("X-Content-Type-Options", "nosniff");
    expect(res.setHeader).toHaveBeenCalledWith("X-Frame-Options", "DENY");
    expect(res.setHeader).toHaveBeenCalledWith("Strict-Transport-Security", expect.stringContaining("max-age=31536000"));
    const cspCall = res.setHeader.mock.calls.find((call: unknown[]) => call[0] === "Content-Security-Policy");
    expect(cspCall?.[1]).toContain("default-src 'self'");
    expect(cspCall?.[1]).toContain("object-src 'none'");
    expect(cspCall?.[1]).toContain("frame-ancestors 'none'");
    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects common secret-file, CMS scanner and traversal probes", () => {
    const middleware = createSuspiciousPathMiddleware();
    for (const path of ["/.env", "/.git/config", "/wp-admin", "/phpmyadmin", "/api/../../etc/passwd", "/api/%00"]) {
      const req: any = { path };
      const res = makeResponse();
      const next = vi.fn();
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(next).not.toHaveBeenCalled();
    }
  });

  it("allows ordinary application routes", () => {
    const req: any = { path: "/api/trpc/products.list" };
    const res = makeResponse();
    const next = vi.fn();
    createSuspiciousPathMiddleware()(req, res, next);
    expect(next).toHaveBeenCalledOnce();
  });
});
