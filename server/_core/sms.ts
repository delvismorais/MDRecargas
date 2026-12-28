import { getDb } from "../db";
import { getApiConfiguration, upsertApiConfiguration } from "../db";
import { ENV } from "./env";

export async function getTelcoSmsApiKey(): Promise<{ apiKey?: string, balanceKey?: string }> {
  const config = await getApiConfiguration("telcosms");
  return {
    apiKey: config?.apiKey || ENV.TELCOSMS_API_KEY,
    balanceKey: config?.apiSecret
  };
}

export async function saveTelcoSmsApiKey(apiKey: string, balanceKey?: string): Promise<boolean> {
  try {
    await upsertApiConfiguration("telcosms", { 
      apiKey: apiKey,
      apiSecret: balanceKey
    });
    return true;
  } catch (error) {
    console.error("[SMS] Failed to save TelcoSMS API keys:", error);
    return false;
  }
}

export async function sendSms(phoneNumber: string, messageBody: string): Promise<boolean> {
  const { apiKey } = await getTelcoSmsApiKey();
  if (!apiKey) {
    console.error("[SMS] TelcoSMS API key not found.");
    return false;
  }

  const url = "https://www.telcosms.co.ao/send_message";
  const body = {
    message: {
      api_key_app: apiKey,
      phone_number: phoneNumber,
      message_body: messageBody,
    },
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[SMS] Failed to send SMS: ${response.status} - ${errorText}`);
      return false;
    }

    const data = await response.json();
    console.log("[SMS] SMS sent successfully:", data);
    return true;
  } catch (error) {
    console.error("[SMS] Error sending SMS:", error);
    return false;
  }
}

/**
 * Envia notificação de SMS para o cliente sobre o status do pedido.
 * A mensagem é otimizada para ter no máximo 70 caracteres.
 */
export interface SmsBalance {
  status: string;
  mensagem: {
    nome: string;
    email: string;
    sms_disponiveis: number;
    sms_enviadas: number;
  };
}

/**
 * Verifica o saldo de SMS e créditos disponíveis na conta TelcoSMS
 */
export async function checkSmsBalance(): Promise<SmsBalance | null> {
  const { balanceKey, apiKey } = await getTelcoSmsApiKey();
  const keyToUse = balanceKey || apiKey;
  
  if (!keyToUse) {
    console.error("[SMS] TelcoSMS API key for balance not found.");
    return null;
  }

  const url = `https://telcosms.co.ao/check_balance?api_key=${keyToUse}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[SMS] Failed to check balance: ${response.status} - ${errorText}`);
      return null;
    }

    const data: SmsBalance = await response.json();
    console.log("[SMS] Balance check successful:", data);
    return data;
  } catch (error) {
    console.error("[SMS] Error checking balance:", error);
    return null;
  }
}

export async function notifyOrderStatusSms(
  phoneNumber: string,
  orderNumber: string,
  status: "created" | "completed",
  trackingUrl?: string,
): Promise<boolean> {
  const statusMessage = status === "created"
    ? `Pedido ${orderNumber} recebido. Aguardando pagamento.`
    : `Pedido ${orderNumber} concluido com sucesso. Obrigado!`;
  const prefix = "MD Recargas: ";
  const linkMessage = trackingUrl ? ` Acompanhe: ${trackingUrl}` : "";
  // Preserva sempre o endereço completo; encurta o texto de estado se necessário.
  const availableStatusLength = Math.max(0, 160 - prefix.length - linkMessage.length);
  const finalMessage = `${prefix}${statusMessage.slice(0, availableStatusLength)}${linkMessage}`.slice(0, 160);

  console.log(`[SMS] Sending auto notification for order ${orderNumber} to ${phoneNumber}`);
  return sendSms(phoneNumber, finalMessage);
}


export async function notifyAffiliateSaleSms(phoneNumber: string, orderNumber: string, status: "created" | "completed", commissionAmount?: number): Promise<boolean> {
  const commissionKz = commissionAmount ? ` Comissao: ${Math.round(commissionAmount / 100)} Kz.` : "";
  const message = status === "completed"
    ? `MD Recargas: venda ${orderNumber} concluida.${commissionKz}`
    : `MD Recargas: nova venda ${orderNumber} no seu codigo.`;
  return sendSms(phoneNumber, message.substring(0, 160));
}
