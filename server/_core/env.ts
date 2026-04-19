export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  // forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "", // Desativado, pois não está no Manus
  // forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "", // Desativado, pois não está no Manus
  forgeApiUrl: "", // Manter a variável, mas vazia, para evitar erros de compilação/runtime em outros locais
  forgeApiKey: "", // Manter a variável, mas vazia, para evitar erros de compilação/runtime em outros locais
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  // Configurações de E-mail
  emailHost: process.env.EMAIL_HOST ?? "",
  emailPort: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT) : 587,
  emailUser: process.env.EMAIL_USER ?? "",
  emailPass: process.env.EMAIL_PASS ?? "",
  adminEmail: process.env.ADMIN_EMAIL ?? "delvismorais7@gmail.com",
  // Configurações de WhatsApp (API Oficial da Meta)
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
  adminWhatsappNumber: process.env.ADMIN_WHATSAPP_NUMBER ?? "",
  TELCOSMS_API_KEY: process.env.TELCOSMS_API_KEY ?? "",
};
