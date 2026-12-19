import { and, eq, isNotNull, lt } from "drizzle-orm";
import { getDb, getOrderWithItems } from "../db";
import { emailDeliveryEvents, orders } from "../../drizzle/schema";
import { sendEmailDetailed } from "./email";
import { generateDynamicEmailCopy } from "./emailAi";
import { generateEmailHTML, generateEmailSubject } from "./emailTemplates";
import { ENV } from "./env";
import { createOrderTrackingToken, buildOrderTrackingUrl } from "./orderTracking";

const SITE_URL = "https://recargas.morasio.online";

async function claimRecovery(eventKey: string, orderId: number, destination: string) {
  const db = await getDb();
  if (!db) return true;
  try {
    await db.insert(emailDeliveryEvents).values({
      eventKey,
      orderId,
      eventType: "pending_recovery",
      destination,
      status: "queued",
    });
    return true;
  } catch (error: any) {
    const message = String(error?.message || error).toLowerCase();
    if (message.includes("duplicate") || message.includes("unique")) return false;
    console.warn("[Recovery] tabela de eventos indisponível; seguindo sem idempotência:", error?.message || error);
    return true;
  }
}

async function finishRecovery(eventKey: string, success: boolean, providerId?: string, errorMessage?: string) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.update(emailDeliveryEvents)
      .set({
        status: success ? "sent" : "failed",
        providerId: providerId || null,
        errorMessage: errorMessage || null,
        sentAt: success ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(emailDeliveryEvents.eventKey, eventKey));
  } catch (error) {
    console.warn("[Recovery] não foi possível atualizar o evento:", error);
  }
}

export async function runPendingOrderRecovery(limit = 30) {
  if (!ENV.emailRecoveryEnabled) return { scanned: 0, sent: 0, skipped: 0, disabled: true };
  const db = await getDb();
  if (!db) return { scanned: 0, sent: 0, skipped: 0, disabled: false };

  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const candidates = await db.select({
    id: orders.id,
    orderNumber: orders.orderNumber,
    customerName: orders.customerName,
    customerEmail: orders.customerEmail,
    customerPhone: orders.customerPhone,
    status: orders.status,
    totalAmount: orders.totalAmount,
    createdAt: orders.createdAt,
  })
    .from(orders)
    .where(and(eq(orders.status, "pending"), isNotNull(orders.customerEmail), lt(orders.createdAt, cutoff)))
    .orderBy(orders.createdAt)
    .limit(Math.max(1, Math.min(limit, 100)));

  let sent = 0;
  let skipped = 0;
  const dayKey = new Date().toISOString().slice(0, 10);

  for (const order of candidates) {
    if (!order.customerEmail) {
      skipped++;
      continue;
    }
    const eventKey = `order:${order.id}:pending_recovery:${dayKey}`;
    const shouldSend = await claimRecovery(eventKey, order.id, order.customerEmail);
    if (!shouldSend) {
      skipped++;
      continue;
    }

    try {
      const fullOrder = await getOrderWithItems(order.id);
      const trackingUrl = buildOrderTrackingUrl(
        order.orderNumber,
        createOrderTrackingToken(order.id, order.orderNumber),
      );
      const copy = await generateDynamicEmailCopy({
        kind: "cart_recovery",
        recipientName: order.customerName,
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: `${(Math.max(order.totalAmount, 0) / 100).toLocaleString("pt-AO")} Kz`,
        productSummary: fullOrder?.items?.map((item: any) => item.productName).filter(Boolean).slice(0, 3).join(", "),
        trackingUrl,
      });
      const data = {
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        trackingUrl,
        orderNumber: order.orderNumber,
        status: "pending",
        totalAmount: order.totalAmount,
        paymentMethod: fullOrder?.paymentMethod || "whatsapp",
        paymentReference: fullOrder?.paymentReference,
        items: (fullOrder?.items || []).map((item: any) => ({
          productName: item.productName,
          productPrice: item.productPrice,
          quantity: item.quantity,
          gameName: item.gameName,
          playerId: item.playerId,
          playerNickname: item.playerNickname,
          productImage: item.productImage,
        })),
        customSubject: copy.subject,
        customIntro: copy.intro,
        customMessage: copy.message,
        customCtaLabel: copy.ctaLabel,
      };
      const result = await sendEmailDetailed({
        to: order.customerEmail,
        subject: generateEmailSubject("pending", order.orderNumber, copy.subject),
        html: generateEmailHTML(data),
        fromType: "noreply",
      });
      await finishRecovery(eventKey, result.success, result.id, result.error);
      if (result.success) sent++;
      else skipped++;
    } catch (error: any) {
      await finishRecovery(eventKey, false, undefined, error?.message || "Erro na recuperação");
      skipped++;
    }
  }

  return { scanned: candidates.length, sent, skipped, disabled: false };
}
