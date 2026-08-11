export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  // forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "", // Desativado, pois não está no Manus
  // forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "", // Desativado, pois não está no Manus
  forgeApiUrl: "",
  forgeApiKey: "",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  // Configurações de e-mail SMTP
  // Use EMAIL_PROVIDER=zoho para ativar validações de host, porta e TLS do Zoho Mail.
  emailProvider: process.env.EMAIL_PROVIDER?.trim().toLowerCase() || "smtp",
  emailHost: process.env.EMAIL_HOST?.trim() ?? "",
  emailPort: Number.parseInt(process.env.EMAIL_PORT ?? "587", 10),
  emailUser: process.env.EMAIL_USER?.trim() ?? "",
  emailPass: process.env.EMAIL_PASS ?? "",
  emailFrom: process.env.EMAIL_FROM?.trim() || process.env.EMAIL_USER?.trim() || "",
  emailReplyTo: process.env.EMAIL_REPLY_TO?.trim() ?? "",
  emailSecure: process.env.EMAIL_SECURE
    ? process.env.EMAIL_SECURE.toLowerCase() === "true"
    : process.env.EMAIL_PORT === "465",
  emailRequireTls: process.env.EMAIL_REQUIRE_TLS
    ? process.env.EMAIL_REQUIRE_TLS.toLowerCase() === "true"
    : process.env.EMAIL_PORT !== "465",
  // O destino administrativo padrão acompanha o endereço oficial da loja.
  adminEmail: process.env.ADMIN_EMAIL?.trim() || "recargas@morasio.shop",
  // Configurações de WhatsApp (API Oficial da Meta)
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
  adminWhatsappNumber: process.env.ADMIN_WHATSAPP_NUMBER ?? "",
  TELCOSMS_API_KEY: process.env.TELCOSMS_API_KEY ?? "",
};
