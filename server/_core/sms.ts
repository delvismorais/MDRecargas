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
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      // Não registar o corpo devolvido pelo fornecedor: pode conter dados pessoais.
      console.warn(`[SMS] Falha no envio. HTTP ${response.status}.`);
      return false;
    }

    // O fornecedor pode devolver dados do destinatário; não os guardar nos logs.
    await response.text().catch(() => "");
    console.log("[SMS] Envio aceite pelo fornecedor.");
    return true;
  } catch {
    console.error("[SMS] Falha de rede ou timeout no envio.");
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

  // A API actual da TelcoSMS exige a chave na query string. Nunca registar este URL.
  const url = `https://telcosms.co.ao/check_balance?api_key=${encodeURIComponent(keyToUse)}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.warn(`[SMS] Falha ao consultar saldo. HTTP ${response.status}.`);
      return null;
    }

    const data: SmsBalance = await response.json();
    console.log("[SMS] Consulta de saldo concluída.");
    return data;
  } catch {
    console.error("[SMS] Falha de rede ao consultar saldo.");
    return null;
  }
}

export async function notifyOrderStatusSms(phoneNumber: string, orderNumber: string, status: "created" | "completed"): Promise<boolean> {
  let message = "";
  
  if (status === "created") {
    // Ex: Olá, Seu pedido MD12345 foi criado, aguardando pagamento. (61 chars)
    message = `Ola, Seu pedido ${orderNumber} foi criado, aguardando pagamento.`;
  } else if (status === "completed") {
    // Ex: Ola, Seu pedido MD12345 foi concluido com sucesso. Obrigado! (60 chars)
    message = `Ola, Seu pedido ${orderNumber} foi concluido com sucesso. Obrigado!`;
  }

  if (!message) return false;

  // Garantir que não exceda 70 caracteres (segurança extra)
  const finalMessage = message.substring(0, 70);
  
  console.log(`[SMS] A enviar notificação automática do pedido ${orderNumber}.`);
  return sendSms(phoneNumber, finalMessage);
}


export async function notifyAffiliateSaleSms(phoneNumber: string, orderNumber: string, status: "created" | "completed", commissionAmount?: number): Promise<boolean> {
  const commissionKz = commissionAmount ? ` Comissao: ${Math.round(commissionAmount / 100)} Kz.` : "";
  const message = status === "completed"
    ? `MD Recargas: venda ${orderNumber} concluida.${commissionKz}`
    : `MD Recargas: nova venda ${orderNumber} no seu codigo.`;
  return sendSms(phoneNumber, message.substring(0, 160));
}
