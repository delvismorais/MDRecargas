import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { affiliateNotificationEvents } from "../../drizzle/schema";
import { sendEmailDetailed } from "./email";
import { generateDynamicEmailCopy } from "./emailAi";
import { generateAffiliateEmailHTML, generateAffiliateEmailSubject, generateAffiliateEmailText } from "./emailTemplates";
import { notifyAffiliateSaleSms } from "./sms";

const SITE_URL = "https://recargas.morasio.online";

type AffiliateRecipient = {
  id: number;
  firstName?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  affiliateCode?: string | null;
};

type AffiliateOrder = {
  id: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items?: Array<{ productName?: string | null; quantity?: number | null }>;
};

function recipientName(affiliate: AffiliateRecipient) {
  return affiliate.firstName || affiliate.name || "Afiliado MD";
}

function productSummary(order: AffiliateOrder) {
  const items = order.items || [];
  if (!items.length) return "Pedido MD Recargas";
  const first = items[0];
  const name = first.productName || "Produto MD Recargas";
  return items.length > 1 ? `${name} + ${items.length - 1} item(ns)` : name;
}

function eventType(status: "created" | "completed") {
  return status === "completed" ? "sale_completed" as const : "sale_created" as const;
}

function emailKind(status: "created" | "completed") {
  return status === "completed" ? "affiliate_completed" as const : "affiliate_sale" as const;
}

async function claimEvent(input: {
  eventKey: string;
  affiliateId: number;
  orderId: number;
  eventType: "sale_created" | "sale_completed";
  channel: "email" | "sms";
  destination: string;
}) {
  const db = await getDb();
  if (!db) return true;
  try {
    await db.insert(affiliateNotificationEvents).values({
      ...input,
      status: "queued",
    });
    return true;
  } catch (error: any) {
    const message = String(error?.message || error).toLowerCase();
    if (message.includes("duplicate") || message.includes("unique")) return false;
    // Se a migração ainda não foi executada, não impedir a venda; o log orienta o deploy.
    console.warn("[AffiliateNotifications] tabela de eventos indisponível; seguindo sem idempotência:", error?.message || error);
    return true;
  }
}

async function finishEvent(eventKey: string, success: boolean, providerId?: string, errorMessage?: string) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.update(affiliateNotificationEvents)
      .set({
        status: success ? "sent" : "failed",
        providerId: providerId || null,
        errorMessage: errorMessage || null,
        sentAt: success ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(affiliateNotificationEvents.eventKey, eventKey));
  } catch (error) {
    console.warn("[AffiliateNotifications] não foi possível atualizar o evento:", error);
  }
}

async function sendAffiliateEmail(affiliate: AffiliateRecipient, order: AffiliateOrder, status: "created" | "completed", commissionAmount?: number) {
  if (!affiliate.email) return false;
  const type = eventType(status);
  const eventKey = `affiliate:${affiliate.id}:order:${order.id}:${type}:email`;
  const shouldSend = await claimEvent({
    eventKey,
    affiliateId: affiliate.id,
    orderId: order.id,
    eventType: type,
    channel: "email",
    destination: affiliate.email,
  });
  if (!shouldSend) return true;

  const copy = await generateDynamicEmailCopy({
    kind: emailKind(status),
    recipientName: recipientName(affiliate),
    orderNumber: order.orderNumber,
    status: order.status,
    totalAmount: `${(Math.max(order.totalAmount, 0) / 100).toLocaleString("pt-AO")} Kz`,
    productSummary: productSummary(order),
    commissionAmount: commissionAmount ? `${(commissionAmount / 100).toLocaleString("pt-AO")} Kz` : undefined,
    affiliateCode: affiliate.affiliateCode || undefined,
    trackingUrl: `${SITE_URL}/pedido/${encodeURIComponent(order.orderNumber)}`,
  });

  const data = {
    recipientName: recipientName(affiliate),
    affiliateCode: affiliate.affiliateCode,
    orderNumber: order.orderNumber,
    orderStatus: order.status,
    productSummary: productSummary(order),
    orderTotal: order.totalAmount,
    commissionAmount,
    trackingUrl: `${SITE_URL}/pedido/${encodeURIComponent(order.orderNumber)}`,
    affiliateUrl: `${SITE_URL}/afiliados`,
    kind: status === "completed" ? "completed" as const : "sale" as const,
    copy,
  };

  const result = await sendEmailDetailed({
    to: affiliate.email,
    subject: generateAffiliateEmailSubject(data),
    text: generateAffiliateEmailText(data),
    html: generateAffiliateEmailHTML(data),
    fromType: "noreply",
  });
  await finishEvent(eventKey, result.success, result.id, result.error);
  return result.success;
}

async function sendAffiliateSms(affiliate: AffiliateRecipient, order: AffiliateOrder, commissionAmount?: number) {
  if (!affiliate.phone) return false;
  const eventKey = `affiliate:${affiliate.id}:order:${order.id}:sale_completed:sms`;
  const shouldSend = await claimEvent({
    eventKey,
    affiliateId: affiliate.id,
    orderId: order.id,
    eventType: "sale_completed",
    channel: "sms",
    destination: affiliate.phone,
  });
  if (!shouldSend) return true;
  const success = await notifyAffiliateSaleSms(affiliate.phone, order.orderNumber, "completed", commissionAmount);
  await finishEvent(eventKey, success, undefined, success ? undefined : "TelcoSMS não confirmou o envio.");
  return success;
}

export async function notifyAffiliateOfOrder(affiliate: AffiliateRecipient | null | undefined, order: AffiliateOrder, status: "created" | "completed", commissionAmount?: number) {
  if (!affiliate) return { email: false, sms: false };
  const email = await sendAffiliateEmail(affiliate, order, status, commissionAmount).catch((error) => {
    console.error("[AffiliateNotifications] e-mail do afiliado:", error);
    return false;
  });
  const sms = status === "completed"
    ? await sendAffiliateSms(affiliate, order, commissionAmount).catch((error) => {
      console.error("[AffiliateNotifications] SMS do afiliado:", error);
      return false;
    })
    : false;
  return { email, sms };
}
