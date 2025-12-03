import { ENV } from './env';

/**
 * Envia uma mensagem de WhatsApp usando um serviço de terceiros configurado.
 * @param to Número de telefone do destinatário (com código do país).
 * @param message Conteúdo da mensagem.
 */
export async function sendWhatsappMessage({
  to,
  message,
}: {
  to: string;
  message: string;
}) {
  if (!ENV.whatsappApiUrl || !ENV.whatsappApiKey || !ENV.whatsappSenderNumber) {
    console.warn("[WhatsApp] Serviço de WhatsApp não configurado. Verifique as variáveis de ambiente WHATSAPP_API_URL, WHATSAPP_API_KEY e WHATSAPP_SENDER_NUMBER.");
    return false;
  }

  try {
    // Simulação de chamada a um serviço de terceiros (ex: Twilio, MessageBird, etc.)
    const response = await fetch(ENV.whatsappApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ENV.whatsappApiKey}`,
      },
      body: JSON.stringify({
        from: ENV.whatsappSenderNumber,
        to: to,
        body: message,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Erro desconhecido");
      console.error(`[WhatsApp] Falha ao enviar mensagem (${response.status}): ${errorText}`);
      return false;
    }

    console.log(`[WhatsApp] Mensagem enviada para ${to}`);
    return true;
  } catch (error) {
    console.error("[WhatsApp] Erro ao chamar API do WhatsApp:", error);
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
    if (!ENV.adminEmail) {
        console.warn("[WhatsApp] E-mail do administrador não configurado (usado como fallback para número de admin).");
        return false;
    }
    // Assumindo que o número do admin pode ser configurado em uma variável separada ou inferido.
    // Para simplificar, vamos usar uma variável de ambiente ADMIN_WHATSAPP_NUMBER.
    // Como não foi solicitada, vamos usar o ADMIN_EMAIL como um marcador e pedir ao usuário para configurar o número.
    const adminWhatsappNumber = process.env.ADMIN_WHATSAPP_NUMBER;
    
    if (!adminWhatsappNumber) {
        console.warn("[WhatsApp] Número de WhatsApp do administrador não configurado. Por favor, configure ADMIN_WHATSAPP_NUMBER.");
        return false;
    }

    return sendWhatsappMessage({
        to: adminWhatsappNumber,
        message: `[ADMIN] ${message}`,
    });
}
