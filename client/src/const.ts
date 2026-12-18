export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// A marca pública do storefront é fixa para evitar que uma variável antiga de implantação exiba o nome anterior.
export const APP_TITLE = "MD Recargas";

export const APP_LOGO = "https://i.postimg.cc/k4qzP9Dy/MD-Recargas-branca.png";
export const APP_LOGO_DARK = "https://i.postimg.cc/XNtYZKXs/MD-Recargas-22.png";

// Generate login URL at runtime so redirect URI reflects the current origin.
// A configuração OAuth pode não existir em ambientes locais ou após um deploy
// incompleto; nesse caso, nunca devemos lançar "Invalid URL" e derrubar a app.
export const getLoginUrl = () => {
  const oauthPortalUrl = (typeof import.meta.env !== 'undefined' && import.meta.env.VITE_OAUTH_PORTAL_URL) || "";
  const appId = (typeof import.meta.env !== 'undefined' && import.meta.env.VITE_APP_ID) || "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const redirectUri = `${origin}/api/oauth/callback`;
  const state = typeof window !== "undefined" ? btoa(redirectUri) : "";

  if (!oauthPortalUrl) {
    console.warn("[Auth] VITE_OAUTH_PORTAL_URL não configurada. Login externo indisponível.");
    return origin || "/";
  }

  try {
    const url = new URL("/app-auth", oauthPortalUrl);
    url.searchParams.set("appId", appId);
    url.searchParams.set("redirectUri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("type", "signIn");

    return url.toString();
  } catch (error) {
    console.warn("[Auth] URL OAuth inválida. O redirecionamento foi desativado.", error);
    return origin || "/";
  }
};

export const CONTACT_EMAIL = "recargas@morasio.online";
export const CONTACT_PHONE = "+244 973 929 712";
export const CONTACT_WHATSAPP = "244973929712";

export const PAYMENT_METHODS = {
  express: {
    name: "Express",
    number: "973 929 712",
    color: "bg-yellow-500",
  },
  paypay: {
    name: "PayPay AO",
    number: "930 441 438",
    color: "bg-blue-500",
  },
  unitel: {
    name: "Unitel Money",
    number: "973 929 712",
    color: "bg-orange-500",
  },
  iban_bai: {
    name: "IBAN Banco Bai",
    number: "0040.0000.9841.5347.1016.4",
    holder: "Delvis de Jesus Manuel de Morais",
    color: "bg-gray-700",
  },
  iban_bfa: {
    name: "IBAN Banco BFA",
    number: "0006.0000.6124.2719.3019.8",
    holder: "Delvis de Jesus Manuel de Morais",
    color: "bg-gray-600",
  },
  presencial: {
    name: "Pagamento Presencial",
    description: "Pague diretamente em mãos após combinar o local",
    color: "bg-green-600",
  },
} as const;

export function formatPrice(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} Kz`;
}

export function hasPublishedPrice(cents: number | null | undefined): cents is number {
  return typeof cents === "number" && Number.isFinite(cents) && cents > 0;
}

export function formatPriceOrConsultation(cents: number | null | undefined): string {
  return hasPublishedPrice(cents) ? formatPrice(cents) : "Preço sob consulta";
}

export function getWhatsAppLink(message: string): string {
  return `https://wa.me/${CONTACT_WHATSAPP}?text=${encodeURIComponent(message)}`;
}
