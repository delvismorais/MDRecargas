
import { ENV } from "./env";

export interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  /**
   * Define o remetente do e-mail.
   * 'noreply' -> noreply@morasio.online (automático)
   * 'support' -> recargas@morasio.online (manual/suporte)
   */
  fromType?: 'noreply' | 'support' | 'default';
}

export interface DetailedEmailResult {
  success: boolean;
  error?: string;
  id?: string;
  code?: string;
  rejected?: string[];
}

function normalizeRecipients(to: EmailOptions['to']): string[] {
  return (Array.isArray(to) ? to : [to])
    .map((recipient) => recipient.trim())
    .filter(Boolean);
}

function htmlToText(html?: string): string | undefined {
  if (!html) return undefined;
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/p\s*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const FALLBACK_FROM = 'recargas@morasio.online';
const EMAIL_ADDRESS_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Normaliza endereços legados para que o Resend receba sempre um formato válido. */
export function normalizeEmailAddress(value: unknown, fallback = FALLBACK_FROM): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  const match = raw.match(/^\s*(?:([^<>]*)\s*)?<([^<>]+)>\s*$/);
  const address = (match ? match[2] : raw).trim();
  return EMAIL_ADDRESS_RE.test(address) ? address : fallback;
}

function getDisplayName(value: unknown, fallback = 'MD Recargas'): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  const match = raw.match(/^\s*([^<>]+?)\s*<[^<>]+>\s*$/);
  return (match?.[1] || raw).trim() || fallback;
}

function getFromEmail(_fromType: EmailOptions['fromType']): string {
  const configured = ENV.resendFromEmail || process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM;
  const address = normalizeEmailAddress(configured);
  const name = getDisplayName(ENV.resendFromName || process.env.RESEND_FROM_NAME);
  return `${name} <${address}>`;
}

function getReplyTo(): string | undefined {
  const configured = ENV.resendReplyTo || process.env.RESEND_REPLY_TO || process.env.EMAIL_REPLY_TO;
  if (!configured) return undefined;
  return normalizeEmailAddress(configured, '') || undefined;
}

function getApiKey(): string | undefined {
  return process.env.RESEND_API_KEY || ENV.resendApiKey || undefined;
}

async function readResponseJson(response: any): Promise<Record<string, any>> {
  try {
    const data = await response.json();
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

function buildEmailBody(options: EmailOptions) {
  const text = options.text || htmlToText(options.html);
  return {
    from: getFromEmail(options.fromType),
    to: normalizeRecipients(options.to),
    subject: options.subject,
    html: options.html || text || '',
    text: text || undefined,
    reply_to: getReplyTo(),
  };
}

/**
 * Envia um e-mail utilizando a API do Resend.
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn('[Email] RESEND_API_KEY não configurada. Verifique as variáveis no Render.');
    return false;
  }

  const recipients = normalizeRecipients(options.to);
  if (recipients.length === 0) return false;

  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(buildEmailBody(options)),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await readResponseJson(response);
    const rejected = Array.isArray(data.rejected) ? data.rejected : [];
    if (!response.ok || rejected.length > 0) {
      // A resposta do fornecedor pode incluir destinatários ou outros dados pessoais.
      console.error(`[Email] Erro Resend API. HTTP ${response.status}.`);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Email] Falha de rede ao comunicar com o Resend.');
    return false;
  }
}

/**
 * Versão detalhada para o painel administrativo com diagnóstico de erro.
 */
export async function sendEmailDetailed(options: EmailOptions): Promise<DetailedEmailResult> {
  const apiKey = getApiKey();
  if (!apiKey) return { success: false, error: 'RESEND_API_KEY ausente no Render.', code: 'MISSING_KEY' };

  const recipients = normalizeRecipients(options.to);
  if (recipients.length === 0) return { success: false, error: 'Nenhum destinatário válido.', code: 'INVALID_RECIPIENT' };

  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(buildEmailBody(options)),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await readResponseJson(response);
    const rejected = Array.isArray(data.rejected) ? data.rejected : [];
    if (rejected.length > 0) {
      return {
        success: false,
        code: 'RECIPIENT_REJECTED',
        rejected,
        error: data.message || 'Um ou mais destinatários foram rejeitados.',
      };
    }
    if (response.ok) return { success: true, id: data.id };
    return { success: false, error: data.message || 'Erro na API do Resend', code: response.status === 401 || response.status === 403 ? 'EAUTH' : 'API_ERROR' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Falha de conexão com a API', code: 'NETWORK_ERROR' };
  }
}

/**
 * Retorna o estado da configuração de e-mail para o painel de notificações.
 */
export function getEmailConfigStatus() {
  const hasKey = !!getApiKey();
  return {
    provider: 'Resend API (HTTP)',
    configured: hasKey,
    host: 'api.resend.com',
    port: 443,
    user: 'api',
    from: 'recargas@morasio.online',
    issue: hasKey ? null : 'Configuração pendente: Adicione RESEND_API_KEY no Render.',
  };
}

/**
 * Envia um e-mail para o administrador do sistema.
 */
export async function sendAdminEmail(options: Omit<EmailOptions, 'to'>): Promise<boolean> {
  const adminEmail = process.env.ADMIN_EMAIL || 'mdrecargas@morasio.online';
  return sendEmail({
    ...options,
    to: adminEmail,
    subject: `[ADMIN] ${options.subject}`,
    fromType: 'support',
  });
}

/**
 * Verifica se o serviço de e-mail está operacional.
 */
export async function checkEmailService() {
  const apiKey = getApiKey();
  if (!apiKey) return { success: false, error: 'API Key não configurada', code: 'MISSING_KEY' };

  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/domains', {
      headers: { 'Authorization': `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    });
    const data = await readResponseJson(response);
    if (response.status === 401 || response.status === 403) {
      return { success: false, error: 'RESEND_API_KEY recusada ou inválida.', code: 'EAUTH' };
    }
    const success = response.status === 200;
    if (success) console.log('[Email] Ligação com Resend API validada com sucesso.');
    return { success, error: success ? undefined : data.message || 'API Key inválida', code: success ? 'OK' : 'INVALID_KEY' };
  } catch {
    return { success: false, error: 'API Indisponível', code: 'NETWORK_ERROR' };
  }
}

/**
 * Alias para checkEmailService para manter compatibilidade com o bootstrap do servidor.
 */
export async function verifyEmailService() {
  const result = await checkEmailService();
  if (!result.success) {
    console.warn(`[Email] Aviso de inicialização: ${result.error || 'API Key inválida'}`);
  }
  return result.success;
}
