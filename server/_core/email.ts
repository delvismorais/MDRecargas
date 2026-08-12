import * as nodemailer from "nodemailer";
import { ENV } from "./env";

type EmailInput = {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
};

export type EmailConfigStatus = {
  configured: boolean;
  provider: string;
  host: string;
  port: number;
  secure: boolean;
  requireTls: boolean;
  user: string;
  from: string;
  adminEmail: string;
  issue?: string;
  notice?: string;
};

export type EmailDeliveryResult = {
  success: boolean;
  messageId?: string;
  accepted?: string[];
  rejected?: string[];
  error?: string;
  code?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZOHO_HOSTS = new Set(["smtp.zoho.com", "smtppro.zoho.com"]);

function normalizeRecipients(to: string | string[]): string[] {
  return (Array.isArray(to) ? to : [to]).map((recipient) => recipient.trim()).filter(Boolean);
}

function getConfigurationIssue(): string | undefined {
  if (!ENV.emailHost) return "EMAIL_HOST não está configurada.";
  if (!ENV.emailUser) return "EMAIL_USER não está configurada.";
  if (!ENV.emailPass) return "EMAIL_PASS não está configurada.";
  if (!Number.isInteger(ENV.emailPort) || ENV.emailPort <= 0) return "EMAIL_PORT não é válida.";
  if (!(ENV.emailFrom || ENV.emailUser)) return "EMAIL_FROM ou EMAIL_USER não está configurada.";

  if ((ENV.emailProvider || "smtp") === "zoho") {
    if (!ZOHO_HOSTS.has(ENV.emailHost.toLowerCase())) {
      return "Para EMAIL_PROVIDER=zoho, use smtp.zoho.com (plano gratuito/pessoal) ou smtppro.zoho.com (organização paga).";
    }
    if (![465, 587].includes(ENV.emailPort)) {
      return "O Zoho Mail utiliza a porta 465 (SSL) ou 587 (TLS).";
    }
    if (ENV.emailPort === 465 && !ENV.emailSecure) {
      return "No Zoho Mail com porta 465, EMAIL_SECURE deve ser true.";
    }
    if (ENV.emailPort === 587 && (ENV.emailSecure || !ENV.emailRequireTls)) {
      return "No Zoho Mail com porta 587, use EMAIL_SECURE=false e EMAIL_REQUIRE_TLS=true.";
    }
  }

  return undefined;
}

function getEffectiveSender() {
  // O Zoho bloqueia relay quando o endereço FROM não corresponde à caixa autenticada.
  // Por isso, priorizamos a caixa autenticada mesmo que um EMAIL_FROM legado exista no Render.
  if ((ENV.emailProvider || "smtp") === "zoho") return ENV.emailUser;
  return ENV.emailFrom || ENV.emailUser;
}

function getConfigurationNotice(): string | undefined {
  if ((ENV.emailProvider || "smtp") !== "zoho") return undefined;
  if (ENV.emailFrom && ENV.emailFrom.toLowerCase() !== ENV.emailUser.toLowerCase()) {
    return `EMAIL_FROM=${ENV.emailFrom} foi ignorado para o envio: o Zoho usará automaticamente ${ENV.emailUser}, a conta autenticada.`;
  }
  return "Use uma senha de aplicativo do Zoho em EMAIL_PASS quando a autenticação em dois fatores estiver ativa.";
}

export function getEmailConfigStatus(): EmailConfigStatus {
  const issue = getConfigurationIssue();
  return {
    configured: !issue,
    provider: ENV.emailProvider || "smtp",
    host: ENV.emailHost,
    port: ENV.emailPort,
    secure: ENV.emailSecure,
    requireTls: ENV.emailRequireTls,
    user: ENV.emailUser,
    from: getEffectiveSender(),
    adminEmail: ENV.adminEmail,
    ...(issue ? { issue } : {}),
    ...(!issue && getConfigurationNotice() ? { notice: getConfigurationNotice() } : {}),
  };
}

/** Cria o transporte SMTP com TLS moderno e timeouts seguros para Render e Zoho Mail. */
function createTransporter() {
  return nodemailer.createTransport({
    host: ENV.emailHost,
    port: ENV.emailPort,
    secure: ENV.emailSecure,
    requireTLS: ENV.emailRequireTls,
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 45_000,
    tls: {
      minVersion: "TLSv1.2",
      servername: ENV.emailHost,
      rejectUnauthorized: true,
    },
    auth: {
      user: ENV.emailUser,
      pass: ENV.emailPass,
    },
  });
}

function formatFailure(error: any) {
  return {
    message: error?.message,
    code: error?.code,
    command: error?.command,
    responseCode: error?.responseCode,
    response: error?.response,
  };
}

function describeSmtpError(error: any): string {
  const code = String(error?.code || "").toUpperCase();
  const responseCode = Number(error?.responseCode || 0);
  const response = String(error?.response || error?.message || "").toLowerCase();

  if (code === "EAUTH" || responseCode === 535 || response.includes("authentication failed") || response.includes("invalid login")) {
    return "O Zoho recusou a autenticação. Confirme EMAIL_USER e use uma senha de aplicativo válida em EMAIL_PASS; depois reinicie o deploy no Render.";
  }
  if (responseCode === 553 || response.includes("relay") || response.includes("sender address")) {
    return "O Zoho recusou o remetente. EMAIL_FROM deve ser mdrecargas@morasio.shop ou um alias previamente validado nessa caixa.";
  }
  if (code === "ETIMEDOUT" || code === "ESOCKETTIMEDOUT" || code === "ECONNRESET") {
    return "A ligação SMTP expirou. Confirme EMAIL_HOST=smtp.zoho.com, porta 587, EMAIL_SECURE=false e EMAIL_REQUIRE_TLS=true; em seguida faça um novo deploy.";
  }
  if (code === "ENOTFOUND" || code === "ECONNREFUSED") {
    return "O servidor SMTP não pôde ser alcançado. Confirme EMAIL_HOST=smtp.zoho.com e a porta 587 no ambiente Render.";
  }
  if (response.includes("certificate") || code === "CERT_HAS_EXPIRED") {
    return "Falha na validação TLS do SMTP. Use smtp.zoho.com com TLS na porta 587 e mantenha a verificação de certificado ativa.";
  }
  return "O SMTP recusou o envio. Consulte o registo [Email] no Render para o código técnico e revise as variáveis EMAIL_* do Zoho.";
}

/** Verifica conexão e autenticação SMTP sem enviar mensagem. */
export async function checkEmailService(): Promise<EmailDeliveryResult> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Serviço SMTP não configurado: ${issue}`);
    return { success: false, error: issue, code: "CONFIGURATION" };
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log(`[Email] Conexão ${(ENV.emailProvider || "smtp").toUpperCase()} verificada: ${ENV.emailHost}:${ENV.emailPort}`);
    return { success: true };
  } catch (error: any) {
    console.error("[Email] Falha na verificação SMTP:", formatFailure(error));
    return { success: false, error: describeSmtpError(error), code: error?.code || String(error?.responseCode || "SMTP") };
  }
}

export async function verifyEmailService(): Promise<boolean> {
  return (await checkEmailService()).success;
}

/** Envia o e-mail e devolve diagnóstico estruturado para os fluxos administrativos. */
export async function sendEmailDetailed({ to, subject, text, html }: EmailInput): Promise<EmailDeliveryResult> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Envio ignorado: ${issue}`);
    return { success: false, error: issue, code: "CONFIGURATION" };
  }

  const recipients = normalizeRecipients(to);
  if (!recipients.length || recipients.some((recipient) => !EMAIL_PATTERN.test(recipient))) {
    console.error("[Email] Destinatário inválido.");
    return { success: false, error: "O destinatário do e-mail é inválido.", code: "INVALID_RECIPIENT" };
  }
  if (!subject.trim() || (!text?.trim() && !html?.trim())) {
    console.error("[Email] Assunto e conteúdo são obrigatórios.");
    return { success: false, error: "Assunto e conteúdo do e-mail são obrigatórios.", code: "INVALID_CONTENT" };
  }

  try {
    const transporter = createTransporter();
    const plainText = text?.trim() || (html || "").replace(/<[^>]*>?/gm, "").trim();
    const sender = getEffectiveSender();
    if ((ENV.emailProvider || "smtp") === "zoho" && ENV.emailFrom && ENV.emailFrom.toLowerCase() !== ENV.emailUser.toLowerCase()) {
      console.warn(`[Email] EMAIL_FROM legado ignorado; remetente Zoho efetivo: ${sender}`);
    }
    console.log(`[Email] Enviando via ${(ENV.emailProvider || "smtp").toUpperCase()} para: ${recipients.join(", ")}`);
    const info = await transporter.sendMail({
      from: `MD Recargas <${sender}>`,
      replyTo: ENV.emailReplyTo || sender,
      to: recipients.join(", "),
      subject: subject.trim(),
      text: plainText,
      html: html || undefined,
    });

    const rejected = (info.rejected || []).map(String);
    if (rejected.length) {
      console.error("[Email] Destinatários rejeitados pelo SMTP:", rejected);
      return { success: false, messageId: info.messageId, accepted: (info.accepted || []).map(String), rejected, error: "O servidor SMTP recusou um ou mais destinatários.", code: "RECIPIENT_REJECTED" };
    }

    console.log(`[Email] Enviado com sucesso. Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId, accepted: (info.accepted || []).map(String) };
  } catch (error: any) {
    console.error("[Email] Erro no envio SMTP:", formatFailure(error));
    return { success: false, error: describeSmtpError(error), code: error?.code || String(error?.responseCode || "SMTP") };
  }
}

/** Compatibilidade para os fluxos existentes que apenas precisam do sucesso/falha. */
export async function sendEmail(input: EmailInput): Promise<boolean> {
  return (await sendEmailDetailed(input)).success;
}

export async function sendAdminEmail({ subject, text, html }: Omit<EmailInput, "to">): Promise<boolean> {
  if (!ENV.adminEmail) {
    console.warn("[Email] ADMIN_EMAIL não está configurado.");
    return false;
  }
  return sendEmail({ to: ENV.adminEmail, subject: `[ADMIN] ${subject}`, text, html });
}
