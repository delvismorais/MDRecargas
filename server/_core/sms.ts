import { getDb } from "../db";
import { getApiConfiguration, upsertApiConfiguration } from "../db";
import { ENV } from "./env";

export async function getTelcoSmsApiKey(): Promise<string | undefined> {
  const config = await getApiConfiguration("telcosms");
  return config?.apiKey || ENV.TELCOSMS_API_KEY;
}

export async function saveTelcoSmsApiKey(apiKey: string): Promise<boolean> {
  try {
    await upsertApiConfiguration("telcosms", { apiKey: apiKey });
    return true;
  } catch (error) {
    console.error("[SMS] Failed to save TelcoSMS API key:", error);
    return false;
  }
}

export async function sendSms(phoneNumber: string, messageBody: string): Promise<boolean> {
  const apiKey = await getTelcoSmsApiKey();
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
