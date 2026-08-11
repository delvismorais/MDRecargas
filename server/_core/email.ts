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

function getConfigurationNotice(): string | undefined {
  if ((ENV.emailProvider || "smtp") !== "zoho") return undefined;
  if (ENV.emailFrom && ENV.emailFrom.toLowerCase() !== ENV.emailUser.toLowerCase()) {
    return "No Zoho, EMAIL_FROM deve ser o mesmo endereço autenticado ou um alias validado nessa conta.";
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
    from: ENV.emailFrom || ENV.emailUser,
    adminEmail: ENV.adminEmail,
    ...(issue ? { issue } : {}),
    ...(!issue && getConfigurationNotice() ? { notice: getConfigurationNotice() } : {}),
  };
}

/** Cria o transporte SMTP com TLS moderno e timeouts seguros para o Render. */
function createTransporter() {
  return nodemailer.createTransport({
    host: ENV.emailHost,
    port: ENV.emailPort,
    secure: ENV.emailSecure,
    requireTLS: ENV.emailRequireTls,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
    tls: {
      minVersion: "TLSv1.2",
      servername: ENV.emailHost,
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

/** Verifica conexão e autenticação SMTP sem enviar mensagem. */
export async function verifyEmailService(): Promise<boolean> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Serviço SMTP não configurado: ${issue}`);
    return false;
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log(`[Email] Conexão ${(ENV.emailProvider || "smtp").toUpperCase()} verificada: ${ENV.emailHost}:${ENV.emailPort}`);
    return true;
  } catch (error: any) {
    console.error("[Email] Falha na verificação SMTP:", formatFailure(error));
    return false;
  }
}

/** Envia e-mail e retorna false se houver falha de configuração ou transporte. */
export async function sendEmail({ to, subject, text, html }: EmailInput): Promise<boolean> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Envio ignorado: ${issue}`);
    return false;
  }

  const recipients = normalizeRecipients(to);
  if (!recipients.length || recipients.some((recipient) => !EMAIL_PATTERN.test(recipient))) {
    console.error("[Email] Destinatário inválido.");
    return false;
  }
  if (!subject.trim() || (!text?.trim() && !html?.trim())) {
    console.error("[Email] Assunto e conteúdo são obrigatórios.");
    return false;
  }

  try {
    const transporter = createTransporter();
    const plainText = text?.trim() || (html || "").replace(/<[^>]*>?/gm, "").trim();
    const sender = ENV.emailFrom || ENV.emailUser;
    console.log(`[Email] Enviando via ${(ENV.emailProvider || "smtp").toUpperCase()} para: ${recipients.join(", ")}`);
    const info = await transporter.sendMail({
      from: `MD Recargas <${sender}>`,
      replyTo: ENV.emailReplyTo || sender,
      to: recipients.join(", "),
      subject: subject.trim(),
      text: plainText,
      html: html || undefined,
    });

    console.log(`[Email] Enviado com sucesso. Message ID: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error("[Email] Erro no envio SMTP:", formatFailure(error));
    return false;
  }
}

export async function sendAdminEmail({ subject, text, html }: Omit<EmailInput, "to">): Promise<boolean> {
  if (!ENV.adminEmail) {
    console.warn("[Email] ADMIN_EMAIL não está configurado.");
    return false;
  }
  return sendEmail({ to: ENV.adminEmail, subject: `[ADMIN] ${subject}`, text, html });
}
