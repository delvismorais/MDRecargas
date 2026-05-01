import { TRPCError } from "@trpc/server";
import { ENV } from "./env";
import { sendAdminEmail } from "./email";
import { sendAdminWhatsappMessage } from "./whatsapp";

export type NotificationPayload = {
  title: string;
  content: string;
};

const TITLE_MAX_LENGTH = 1200;
const CONTENT_MAX_LENGTH = 20000;

const trimValue = (value: string): string => value.trim();
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const validatePayload = (input: NotificationPayload): NotificationPayload => {
  if (!isNonEmptyString(input.title)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification title is required.",
    });
  }
  if (!isNonEmptyString(input.content)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification content is required.",
    });
  }

  const title = trimValue(input.title);
  const content = trimValue(input.content);

  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`,
    });
  }

  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`,
    });
  }

  return { title, content };
};

/**
 * Dispatches a project-owner notification through Email and WhatsApp.
 * This replaces the Manus Notification Service dependency.
 * @returns `true` if at least one notification method was successful.
 */
export async function notifyOwner(
  payload: NotificationPayload
): Promise<boolean> {
  const { title, content } = validatePayload(payload);

  // Disparar notificações em paralelo para reduzir latência
  const results = await Promise.all([
    // 1. Send Email Notification
    sendAdminEmail({
      subject: title,
      text: content,
    }).catch(err => {
      console.error("[Notification] Erro ao enviar email admin:", err);
      return false;
    }),

    // 2. Send WhatsApp Notification
    sendAdminWhatsappMessage({
      message: `${title}\n\n${content}`,
    }).catch(err => {
      console.error("[Notification] Erro ao enviar WhatsApp admin:", err);
      return false;
    })
  ]);

  // Retorna true se pelo menos um método de notificação foi bem-sucedido
  return results.some(success => success === true);
}
