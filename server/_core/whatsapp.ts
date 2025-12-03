import { ENV } from './env';

// URL base da API oficial do WhatsApp Business (WABA) da Meta
const WABA_API_BASE_URL = "https://graph.facebook.com/v22.0";

/**
 * Envia uma mensagem de WhatsApp usando a API oficial do WhatsApp Business (WABA) da Meta.
 *
 * Esta função foi adaptada para usar o endpoint de mensagens de texto da API da Meta.
 * Para enviar mensagens de template (necessárias para notificações fora da janela de 24h),
 * seria necessário um endpoint diferente e a aprovação prévia do template.
 *
 * @param to Número de telefone do destinatário (com código do país, sem o '+').
 * @param message Conteúdo da mensagem.
 */
export async function sendWhatsappMessage({
  to,
  message,
}: {
  to: string;
  message: string;
}) {
  if (!ENV.whatsappPhoneNumberId || !ENV.whatsappAccessToken) {
    console.warn(
      "[WhatsApp] Serviço de WhatsApp oficial da Meta não configurado. Verifique as variáveis de ambiente WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_ACCESS_TOKEN."
    );
    return false;
  }

  // O número de telefone do destinatário deve ser formatado sem o '+'
  const formattedTo = to.startsWith("+") ? to.substring(1) : to;

  try {
    const url = `${WABA_API_BASE_URL}/${ENV.whatsappPhoneNumberId}/messages`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.whatsappAccessToken}`,
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: formattedTo,
        type: "text",
        text: {
          body: message,
        },
      }),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      const errorText = JSON.stringify(errorJson, null, 2);
      console.error(
        `[WhatsApp] Falha ao enviar mensagem (${response.status}): ${errorText}`
      );
      return false;
    }

    console.log(`[WhatsApp] Mensagem enviada para ${to}`);
    return true;
  } catch (error) {
    console.error("[WhatsApp] Erro ao chamar API oficial do WhatsApp:", error);
    return false;
  }
}

/**
 * Envia uma mensagem de WhatsApp para o administrador.
 * @param message Conteúdo da mensagem.
 */
export async function sendAdminWhatsappMessage({
  message,
}: {
  message: string;
}) {
  // A variável ADMIN_WHATSAPP_NUMBER deve ser configurada pelo usuário.
  const adminWhatsappNumber = process.env.ADMIN_WHATSAPP_NUMBER;

  if (!adminWhatsappNumber) {
    console.warn(
      "[WhatsApp] Número de WhatsApp do administrador não configurado. Por favor, configure ADMIN_WHATSAPP_NUMBER."
    );
    return false;
  }

  return sendWhatsappMessage({
    to: adminWhatsappNumber,
    message: `[ADMIN] ${message}`,
  });
}
