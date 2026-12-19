import type { CookieOptions, Request } from "express";

/**
 * req.secure respeita a configuração "trust proxy" do Express.
 * Não confiar diretamente em X-Forwarded-Proto enviado pelo cliente.
 */
export function getSessionCookieOptions(
  req: Request
): Pick<CookieOptions, "domain" | "httpOnly" | "path" | "sameSite" | "secure"> {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: req.secure,
  };
}
