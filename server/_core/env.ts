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
  adminEmail: process.env.ADMIN_EMAIL ?? "",
  // Configurações de WhatsApp (usaremos um serviço de terceiros como o Twilio, mas as variáveis são genéricas)
  whatsappApiUrl: process.env.WHATSAPP_API_URL ?? "",
  whatsappApiKey: process.env.WHATSAPP_API_KEY ?? "",
  whatsappSenderNumber: process.env.WHATSAPP_SENDER_NUMBER ?? "",
  };
