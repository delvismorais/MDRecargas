export const AFFILIATE_STORAGE_KEY = "affiliate_code";
export const AFFILIATE_STORAGE_EXPIRY_KEY = "affiliate_code_expires_at";
export const AFFILIATE_COOKIE_DAYS = 30;

function canUseStorage() {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function normalizeAffiliateCode(value: string | null | undefined) {
  return (value || "").trim().replace(/\s+/g, "").toUpperCase().slice(0, 50);
}

export function persistAffiliateCode(value: string | null | undefined) {
  const code = normalizeAffiliateCode(value);
  if (!code || !canUseStorage()) return code;

  const expiresAt = Date.now() + AFFILIATE_COOKIE_DAYS * 24 * 60 * 60 * 1000;
  localStorage.setItem(AFFILIATE_STORAGE_KEY, code);
  localStorage.setItem(AFFILIATE_STORAGE_EXPIRY_KEY, String(expiresAt));
  return code;
}

export function getStoredAffiliateCode() {
  if (!canUseStorage()) return "";

  const code = normalizeAffiliateCode(
    localStorage.getItem(AFFILIATE_STORAGE_KEY)
  );
  const expiresAt = Number(
    localStorage.getItem(AFFILIATE_STORAGE_EXPIRY_KEY) || 0
  );

  if (!code || (expiresAt > 0 && expiresAt < Date.now())) {
    clearStoredAffiliateCode();
    return "";
  }

  return code;
}

export function clearStoredAffiliateCode() {
  if (!canUseStorage()) return;
  localStorage.removeItem(AFFILIATE_STORAGE_KEY);
  localStorage.removeItem(AFFILIATE_STORAGE_EXPIRY_KEY);
}

export function captureAffiliateCodeFromUrl() {
  if (typeof window === "undefined") return "";

  const params = new URLSearchParams(window.location.search);
  const code =
    params.get("ref") || params.get("convite") || params.get("affiliate");
  return code ? persistAffiliateCode(code) : getStoredAffiliateCode();
}

export function createAffiliateLink(
  code: string,
  origin = typeof window !== "undefined" ? window.location.origin : ""
) {
  const normalizedCode = normalizeAffiliateCode(code);
  return `${origin}/?ref=${encodeURIComponent(normalizedCode)}`;
}
