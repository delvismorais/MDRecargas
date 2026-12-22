import type { CookieOptions, Request } from "express";

/**
 * Em produção o cookie é sempre Secure, mesmo quando o TLS termina no proxy.
 * Em desenvolvimento, respeita req.secure e a configuração trust proxy do Express.
 */
export function getSessionCookieOptions(
  req: Request
): Pick<CookieOptions, "domain" | "httpOnly" | "path" | "sameSite" | "secure"> {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || req.secure,
  };
}
