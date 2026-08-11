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
  host: string;
  port: number;
  secure: boolean;
  user: string;
  from: string;
  adminEmail: string;
  issue?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeRecipients(to: string | string[]): string[] {
  return (Array.isArray(to) ? to : [to])
    .map((recipient) => recipient.trim())
    .filter(Boolean);
}

function getConfigurationIssue(): string | undefined {
  if (!ENV.emailHost) return "EMAIL_HOST não está configurada.";
  if (!ENV.emailUser) return "EMAIL_USER não está configurada.";
  if (!ENV.emailPass) return "EMAIL_PASS não está configurada.";
  if (!Number.isInteger(ENV.emailPort) || ENV.emailPort <= 0) {
    return "EMAIL_PORT não é válida.";
  }
  if (!(ENV.emailFrom || ENV.emailUser)) return "EMAIL_FROM ou EMAIL_USER não está configurada.";
  return undefined;
}

export function getEmailConfigStatus(): EmailConfigStatus {
  const issue = getConfigurationIssue();
  return {
    configured: !issue,
    host: ENV.emailHost,
    port: ENV.emailPort,
    secure: ENV.emailSecure,
    user: ENV.emailUser,
    from: ENV.emailFrom || ENV.emailUser,
    adminEmail: ENV.adminEmail,
    ...(issue ? { issue } : {}),
  };
}

/**
 * Cria um transporter novo com as configurações atuais do processo.
 * Os timeouts evitam que o painel fique preso indefinidamente quando o SMTP
 * está bloqueado ou quando a porta/host estão incorretos.
 */
function createTransporter() {
  return nodemailer.createTransport({
    host: ENV.emailHost,
    port: ENV.emailPort,
    secure: ENV.emailSecure,
    requireTLS: ENV.emailRequireTls,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: {
      user: ENV.emailUser,
      pass: ENV.emailPass,
    },
  });
}

/** Verifica se o SMTP aceita conexão e autenticação. Não envia mensagem. */
export async function verifyEmailService(): Promise<boolean> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Serviço SMTP não configurado: ${issue}`);
    return false;
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log(`[Email] Conexão SMTP verificada: ${ENV.emailHost}:${ENV.emailPort}`);
    return true;
  } catch (error: any) {
    console.error("[Email] Falha na verificação SMTP:", {
      message: error?.message,
      code: error?.code,
      command: error?.command,
      responseCode: error?.responseCode,
    });
    return false;
  }
}

/**
 * Envia um e-mail e retorna false apenas quando a configuração ou o transporte
 * falhar. O método mantém retorno booleano para não quebrar os chamadores atuais.
 */
export async function sendEmail({ to, subject, text, html }: EmailInput): Promise<boolean> {
  const issue = getConfigurationIssue();
  if (issue) {
    console.warn(`[Email] Envio ignorado: ${issue}`);
    return false;
  }

  const recipients = normalizeRecipients(to);
  if (recipients.length === 0 || recipients.some((recipient) => !EMAIL_PATTERN.test(recipient))) {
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

    console.log(`[Email] Enviando para: ${recipients.join(", ")}`);
    const info = await transporter.sendMail({
    from: ENV.emailFrom || ENV.emailUser,
    replyTo: ENV.emailReplyTo || ENV.emailFrom || ENV.emailUser,
      to: recipients.join(", "),
      subject: subject.trim(),
      text: plainText,
      html: html || undefined,
    });

    console.log(`[Email] Enviado com sucesso. Message ID: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error("[Email] Erro no envio SMTP:", {
      message: error?.message,
      code: error?.code,
      command: error?.command,
      responseCode: error?.responseCode,
    });
    return false;
  }
}

export async function sendAdminEmail({ subject, text, html }: Omit<EmailInput, "to">): Promise<boolean> {
  if (!ENV.adminEmail) {
    console.warn("[Email] ADMIN_EMAIL não está configurado.");
    return false;
  }

  return sendEmail({
    to: ENV.adminEmail,
    subject: `[ADMIN] ${subject}`,
    text,
    html,
  });
}
