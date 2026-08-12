import { ENV } from './env';

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  /**
   * Define o remetente do e-mail.
   * 'noreply' -> noreply@morasio.shop (automático)
   * 'support' -> recargas@morasio.shop (manual/suporte)
   */
  fromType?: 'noreply' | 'support' | 'default';
}

/**
 * Envia um e-mail utilizando a API do Resend.
 * Resolve definitivamente os erros de timeout e porta do SMTP (Zoho).
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY || process.env.EMAIL_PASS;
  
  // Lógica de múltiplos remetentes baseada no domínio verificado morasio.shop
  let fromEmail = 'MD Recargas <recargas@morasio.shop>';
  if (options.fromType === 'noreply') {
    fromEmail = 'MD Recargas <noreply@morasio.shop>';
  } else if (options.fromType === 'support') {
    fromEmail = 'Suporte MD <recargas@morasio.shop>';
  }

  if (!apiKey) {
    console.warn('[Email] RESEND_API_KEY não configurada. Verifique as variáveis no Render.');
    return false;
  }

  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [options.to],
        subject: options.subject,
        html: options.html || options.text,
        text: options.text,
        reply_to: 'recargas@morasio.shop'
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[Email] Erro Resend API:', data);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Email] Falha crítica na requisição ao Resend:', error);
    return false;
  }
}

/**
 * Versão detalhada para o painel administrativo com diagnóstico de erro.
 */
export async function sendEmailDetailed(options: EmailOptions): Promise<{ success: boolean; error?: string; id?: string }> {
  const apiKey = process.env.RESEND_API_KEY || process.env.EMAIL_PASS;
  
  let fromEmail = 'MD Recargas <recargas@morasio.shop>';
  if (options.fromType === 'noreply') {
    fromEmail = 'MD Recargas <noreply@morasio.shop>';
  }

  if (!apiKey) return { success: false, error: 'RESEND_API_KEY ausente no Render.' };

  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [options.to],
        subject: options.subject,
        html: options.html || options.text,
        reply_to: 'recargas@morasio.shop'
      }),
    });

    const data = await response.json();
    if (response.ok) return { success: true, id: data.id };
    return { success: false, error: (data as any).message || 'Erro na API do Resend' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Falha de conexão com a API' };
  }
}

/**
 * Retorna o estado da configuração de e-mail para o painel de notificações.
 */
export function getEmailConfigStatus() {
  const hasKey = !!(process.env.RESEND_API_KEY || process.env.EMAIL_PASS);
  return {
    provider: 'Resend API (HTTP)',
    configured: hasKey,
    host: 'api.resend.com',
    port: 443,
    user: 'api',
    from: 'recargas@morasio.shop',
    issue: hasKey ? null : 'Configuração pendente: Adicione RESEND_API_KEY no Render.',
  };
}

/**
 * Envia um e-mail para o administrador do sistema.
 */
export async function sendAdminEmail(options: Omit<EmailOptions, 'to'>): Promise<boolean> {
  const adminEmail = process.env.ADMIN_EMAIL || 'mdrecargas@morasio.shop';
  return sendEmail({
    ...options,
    to: adminEmail,
    subject: `[ADMIN] ${options.subject}`,
    fromType: 'support'
  });
}

/**
 * Verifica se o serviço de e-mail está operacional.
 */
export async function checkEmailService() {
  const apiKey = process.env.RESEND_API_KEY || process.env.EMAIL_PASS;
  if (!apiKey) return { success: false, error: 'API Key não configurada', code: 'MISSING_KEY' };
  
  // Simples ping na API para validar a chave
  try {
    const response = await (globalThis as any).fetch('https://api.resend.com/domains', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const success = response.status === 200;
    if (success) console.log('[Email] Ligação com Resend API validada com sucesso.');
    return { success, code: success ? 'OK' : 'INVALID_KEY' };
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
