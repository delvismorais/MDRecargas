const emailProvider = process.env.EMAIL_PROVIDER?.trim().toLowerCase() || "smtp";
const emailHost = process.env.EMAIL_HOST?.trim() || (emailProvider === "zoho" ? "smtp.zoho.com" : "");
const emailPort = Number.parseInt(process.env.EMAIL_PORT ?? "587", 10);
const rawTrustProxyHops = process.env.TRUST_PROXY_HOPS?.trim() || "0";
const parsedTrustProxyHops = /^\d+$/.test(rawTrustProxyHops) ? Number(rawTrustProxyHops) : Number.NaN;
const trustProxyHops = Number.isInteger(parsedTrustProxyHops) && parsedTrustProxyHops >= 0 && parsedTrustProxyHops <= 10
  ? parsedTrustProxyHops
  : 0;

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.APP_SECRET_KEY?.trim() || process.env.JWT_SECRET?.trim() || "",
  orderTrackingTokenSecret: process.env.ORDER_TRACKING_TOKEN_SECRET?.trim() || process.env.APP_SECRET_KEY?.trim() || process.env.JWT_SECRET?.trim() || "",
  orderTrackingLegacyTokenSecret: process.env.ORDER_TRACKING_TOKEN_LEGACY_SECRET?.trim() || "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  appName: process.env.APP_NAME?.trim() || "MD Recargas",
  publicSiteUrl: (process.env.PUBLIC_SITE_URL?.trim() || "https://recargas.morasio.online").replace(/\/+$/, ""),
  productFeedUsername: process.env.PRODUCT_FEED_USERNAME?.trim() || "",
  productFeedPassword: process.env.PRODUCT_FEED_PASSWORD || "",
  productFeedSessionSecret: process.env.PRODUCT_FEED_SESSION_SECRET?.trim() || "",
  productFeedMarketConfirmed: /^(1|true|yes|sim)$/i.test(process.env.PRODUCT_FEED_MARKET_CONFIRMED || ""),
  appEnv: process.env.APP_ENV?.trim() || process.env.NODE_ENV || "development",
  healthCheckEnabled: !/^(0|false|no)$/i.test(process.env.HEALTH_CHECK_ENABLED || "true"),
  healthCheckPath: process.env.HEALTH_CHECK_PATH?.trim() || "/api/health",
  corsAllowedOrigins: process.env.CORS_ALLOWED_ORIGINS?.trim() || "",
  rateLimitEnabled: !/^(0|false|no|nao)$/i.test(process.env.RATE_LIMIT_ENABLED || "true"),
  trustProxyHops,
  resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || process.env.EMAIL_FROM?.trim() || "recargas@morasio.online",
  resendFromName: process.env.RESEND_FROM_NAME?.trim() || "MD Recargas",
  resendReplyTo: process.env.RESEND_REPLY_TO?.trim() || process.env.EMAIL_REPLY_TO?.trim() || "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL?.trim() ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY?.trim() ?? "",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
  // Provedores opcionais de baixo custo/gratuitos, usados apenas no servidor.
  openRouterApiKey: process.env.OPENROUTER_API_KEY?.trim() ?? "",
  openRouterModel: process.env.OPENROUTER_MODEL?.trim() || "openrouter/free",
  groqApiKey: process.env.GROQ_API_KEY?.trim() ?? "",
  groqModel: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b",
  // Modelo configurável; Gemini 2.5 Flash oferece baixa latência e raciocínio para o assistente de catálogo.
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
  llmProvider: process.env.LLM_PROVIDER?.trim().toLowerCase() || "groq",
  llmModel: process.env.LLM_MODEL?.trim() || "gpt-5-mini",
  // Zoho Mail: a caixa MD Recargas foi validada em smtp.zoho.com:587 com TLS.
  emailProvider,
  emailHost,
  emailPort,
  emailUser: process.env.EMAIL_USER?.trim() ?? "",
  emailPass: process.env.EMAIL_PASS ?? "",
  emailFrom: process.env.EMAIL_FROM?.trim() || process.env.EMAIL_USER?.trim() || "",
  emailReplyTo: process.env.EMAIL_REPLY_TO?.trim() ?? "",
  emailSecure: process.env.EMAIL_SECURE
    ? process.env.EMAIL_SECURE.toLowerCase() === "true"
    : emailPort === 465,
  emailRequireTls: process.env.EMAIL_REQUIRE_TLS
    ? process.env.EMAIL_REQUIRE_TLS.toLowerCase() === "true"
    : emailPort !== 465,
  // Sem ADMIN_EMAIL explícito, use a mesma caixa SMTP validada para não perder alertas automáticos.
  adminEmail: process.env.ADMIN_EMAIL?.trim() || process.env.EMAIL_USER?.trim() || "mdrecargas@morasio.online",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailNoreply: process.env.EMAIL_NOREPLY || "MD Recargas <noreply@morasio.online>",
  aiEmailsEnabled: /^(1|true|yes|sim)$/i.test(process.env.AI_EMAILS_ENABLED || ""),
  emailRecoveryEnabled: !/^(0|false|no|nao)$/i.test(process.env.EMAIL_RECOVERY_ENABLED || "true"),
  recoveryCronSecret: process.env.RECOVERY_CRON_SECRET?.trim() ?? "",
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
  whatsappOrderTemplateName: process.env.WHATSAPP_ORDER_TEMPLATE_NAME?.trim() || "md_order_created",
  whatsappOrderTemplateLanguage: process.env.WHATSAPP_ORDER_TEMPLATE_LANGUAGE?.trim() || "pt_PT",
  adminWhatsappNumber: process.env.ADMIN_WHATSAPP_NUMBER ?? "",
  TELCOSMS_API_KEY: process.env.TELCOSMS_API_KEY ?? "",
};


/**
 * Falha cedo em produção se a chave que assina sessões JWT estiver ausente
 * ou for demasiado curta. A chave de tracking mantém o fallback legado para
 * não invalidar links de pedidos já enviados, mas recomenda uma chave própria.
 */
export function validateSecurityEnvironment(): void {
  if (!ENV.isProduction) return;

  if (Buffer.byteLength(ENV.cookieSecret, "utf8") < 32) {
    throw new Error(
      "[Security] APP_SECRET_KEY ou JWT_SECRET deve estar configurado com pelo menos 32 bytes em produção."
    );
  }

  const dedicatedTrackingSecret = process.env.ORDER_TRACKING_TOKEN_SECRET?.trim();
  if (dedicatedTrackingSecret && Buffer.byteLength(dedicatedTrackingSecret, "utf8") < 32) {
    throw new Error(
      "[Security] ORDER_TRACKING_TOKEN_SECRET deve ter pelo menos 32 bytes."
    );
  }

  if (!dedicatedTrackingSecret) {
    console.warn(
      "[Security] ORDER_TRACKING_TOKEN_SECRET não definido. O tracking ainda usa o segredo de sessão por compatibilidade; configure uma chave dedicada para separar os riscos."
    );
  } else if (dedicatedTrackingSecret === ENV.cookieSecret) {
    console.warn(
      "[Security] ORDER_TRACKING_TOKEN_SECRET está igual ao segredo de sessão. Utilize duas chaves independentes."
    );
  }

  if (ENV.trustProxyHops === 0) {
    console.warn(
      "[Security] TRUST_PROXY_HOPS=0. Se o serviço estiver atrás do proxy do Render/Cloudflare, confirme a cadeia de proxies e configure o número correto de saltos para que req.ip identifique corretamente os clientes."
    );
  }

  if (!ENV.recoveryCronSecret) {
    console.warn(
      "[Security] RECOVERY_CRON_SECRET não configurado. O endpoint interno de recuperação permanecerá desativado."
    );
  }
}
