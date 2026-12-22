import { afterEach, describe, expect, it, vi } from "vitest";
import { getSessionCookieOptions } from "./cookies";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("session cookie options", () => {
  it("always marks the session cookie Secure in production behind a TLS proxy", () => {
    vi.stubEnv("NODE_ENV", "production");

    const options = getSessionCookieOptions({ secure: false } as any);

    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.secure).toBe(true);
    expect(options.domain).toBeUndefined();
  });

  it("respects the request transport in development", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(getSessionCookieOptions({ secure: true } as any).secure).toBe(true);
    expect(getSessionCookieOptions({ secure: false } as any).secure).toBe(false);
  });
});
