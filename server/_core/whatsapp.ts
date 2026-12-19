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


type OrderCreatedWhatsappPayload = {
  to: string;
  customerName: string;
  orderNumber: string;
  status: string;
  totalAmount: string;
  trackingUrl: string;
};

function normalizeWhatsAppNumber(value: string): string | null {
  let digits = value.replace(/\\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Números nacionais angolanos têm 9 dígitos; acrescentar o indicativo 244.
  if (digits.length === 9 && digits.startsWith("9")) digits = `244${digits}`;
  if (!/^\\d{10,15}$/.test(digits)) return null;
  return digits;
}

/**
 * Notificação transacional para novos pedidos.
 * A Meta exige um template aprovado para iniciar uma conversa fora da janela de 24 horas.
 * Template esperado: 5 parâmetros de corpo, na ordem definida em GUIA_CONFIGURACAO_WABA.md.
 */
export async function sendOrderCreatedWhatsappMessage(payload: OrderCreatedWhatsappPayload): Promise<boolean> {
  const templateName = ENV.whatsappOrderTemplateName;
  const languageCode = ENV.whatsappOrderTemplateLanguage || "pt_PT";
  const recipient = normalizeWhatsAppNumber(payload.to);

  if (!ENV.whatsappPhoneNumberId || !ENV.whatsappAccessToken) {
    console.warn("[WhatsApp] Credenciais WABA não configuradas; notificação do cliente ignorada.");
    return false;
  }
  if (!templateName) {
    console.warn("[WhatsApp] WHATSAPP_ORDER_TEMPLATE_NAME não configurado; notificação do cliente ignorada.");
    return false;
  }
  if (!recipient) {
    console.warn("[WhatsApp] Telefone do cliente inválido para envio internacional.");
    return false;
  }

  const parameters = [
    payload.customerName.trim().split(/\\s+/)[0] || "Cliente",
    payload.orderNumber,
    payload.status,
    payload.totalAmount,
    payload.trackingUrl,
  ].map((text) => ({ type: "text", text: String(text).slice(0, 1024) }));

  try {
    const response = await fetch(`${WABA_API_BASE_URL}/${ENV.whatsappPhoneNumberId}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.whatsappAccessToken}`,
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: templateName,
          language: { code: languageCode },
          components: [{ type: "body", parameters }],
        },
      }),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      console.error(`[WhatsApp] Falha no template transacional (${response.status}):`, errorJson);
      return false;
    }

    console.log(`[WhatsApp] Notificação de pedido enviada. Pedido: ${payload.orderNumber}`);
    return true;
  } catch (error) {
    console.error("[WhatsApp] Erro ao enviar template de pedido:", error);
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
  // Usar a variável de ambiente centralizada no ENV
  const adminWhatsappNumber = ENV.adminWhatsappNumber;

  if (!adminWhatsappNumber) {
    console.warn(
      "[WhatsApp] Número de WhatsApp do administrador não configurado. Por favor, configure ADMIN_WHATSAPP_NUMBER nas variáveis de ambiente."
    );
    return false;
  }

  return sendWhatsappMessage({
    to: adminWhatsappNumber,
    message: `[ADMIN] ${message}`,
  });
}
