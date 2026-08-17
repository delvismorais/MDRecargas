import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { emailTemplates } from "../../drizzle/schema";
import { ENV } from "./env";
import { invokeLLM, isLLMConfigured } from "./llm";

export interface DynamicEmailCopy {
  subject: string;
  intro: string;
  message: string;
  ctaLabel: string;
}

export interface DynamicEmailContext {
  kind: "order" | "affiliate_sale" | "affiliate_completed" | "cart_recovery" | "affiliate_welcome";
  recipientName: string;
  orderNumber?: string;
  status?: string;
  totalAmount?: string;
  productSummary?: string;
  commissionAmount?: string;
  affiliateCode?: string;
  trackingUrl?: string;
}

const FALLBACKS: Record<DynamicEmailContext["kind"], DynamicEmailCopy> = {
  order: {
    subject: "Atualização do seu pedido",
    intro: "A sua compra na MD Recargas teve uma nova atualização.",
    message: "Consulte os detalhes e acompanhe o pedido pelo botão abaixo.",
    ctaLabel: "Acompanhar pedido",
  },
  affiliate_sale: {
    subject: "Venda atribuída ao seu código",
    intro: "Uma nova venda foi associada ao seu código de afiliado MD.",
    message: "A comissão ficará disponível conforme as regras do programa e o estado do pedido.",
    ctaLabel: "Ver área de afiliado",
  },
  affiliate_completed: {
    subject: "Venda concluída: comissão validada",
    intro: "Uma venda atribuída ao seu código foi concluída com sucesso.",
    message: "A comissão correspondente foi validada no seu saldo de afiliado.",
    ctaLabel: "Consultar comissões",
  },
  cart_recovery: {
    subject: "Ainda pensando na sua recarga?",
    intro: "Os produtos que você consultou continuam esperando por você na MD Recargas.",
    message: "Volte ao site para concluir a compra quando estiver pronto.",
    ctaLabel: "Voltar à loja",
  },
  affiliate_welcome: {
    subject: "Bem-vindo ao programa de afiliados MD",
    intro: "Agora você pode recomendar a MD Recargas e acompanhar as suas vendas.",
    message: "Use o seu código com responsabilidade e consulte as regras no painel.",
    ctaLabel: "Abrir área de afiliado",
  },
};

function clean(value: unknown, max: number): string {
  return String(value ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

function parseJson(content: string): Partial<DynamicEmailCopy> | null {
  const normalized = content.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    const parsed = JSON.parse(normalized);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    const match = normalized.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const parsed = JSON.parse(match[0]);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }
}

function fallback(kind: DynamicEmailContext["kind"]): DynamicEmailCopy {
  return { ...FALLBACKS[kind] };
}

function templateSlug(kind: DynamicEmailContext["kind"]): string | null {
  if (kind === "affiliate_sale") return "affiliate-sale-created";
  if (kind === "affiliate_completed") return "affiliate-sale-completed";
  if (kind === "affiliate_welcome") return "affiliate-welcome";
  if (kind === "cart_recovery") return "cart-recovery";
  return null;
}

function renderTemplate(value: string, context: DynamicEmailContext): string {
  const values: Record<string, string> = {
    nome: context.recipientName,
    cliente: context.recipientName,
    pedido: context.orderNumber || "",
    valor: context.totalAmount || "",
    comissao: context.commissionAmount || "",
    codigo: context.affiliateCode || "",
    produto: context.productSummary || "",
    link: context.trackingUrl || "",
  };
  return value.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, key: string) => values[key.toLowerCase()] || "");
}

async function configuredTemplateCopy(context: DynamicEmailContext): Promise<DynamicEmailCopy | null> {
  const slug = templateSlug(context.kind);
  if (!slug) return null;
  try {
    const db = await getDb();
    if (!db) return null;
    const rows = await db.select().from(emailTemplates).where(eq(emailTemplates.slug, slug)).limit(1);
    const template = rows[0];
    if (!template || template.isActive !== 1) return null;
    return {
      subject: renderTemplate(template.subjectTemplate, context).slice(0, 80),
      intro: renderTemplate(template.introTemplate, context).slice(0, 180),
      message: renderTemplate(template.messageTemplate, context).slice(0, 300),
      ctaLabel: template.ctaLabel.slice(0, 32),
    };
  } catch (error) {
    console.warn("[EmailAI] modelo personalizado indisponível; usando modelo padrão:", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function generateDynamicEmailCopy(context: DynamicEmailContext): Promise<DynamicEmailCopy> {
  const base = (await configuredTemplateCopy(context)) || fallback(context.kind);
  if (!ENV.aiEmailsEnabled || !isLLMConfigured()) return base;

  try {
    const result = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Você escreve copy curta e profissional para e-mails da MD Recargas, uma loja angolana de recargas digitais. Responda exclusivamente em JSON válido com subject, intro, message e ctaLabel. Não invente preços, datas, estados, comissões ou links. Não inclua HTML, emojis em excesso, saudações repetidas, dados sensíveis ou instruções de pagamento. Mantenha subject com até 80 caracteres, intro com até 180, message com até 300 e ctaLabel com até 32 caracteres.",
        },
        {
          role: "user",
          content: JSON.stringify(context),
        },
      ],
      maxTokens: 500,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "md_email_copy",
          strict: true,
          schema: {
            type: "object",
            properties: {
              subject: { type: "string" },
              intro: { type: "string" },
              message: { type: "string" },
              ctaLabel: { type: "string" },
            },
            required: ["subject", "intro", "message", "ctaLabel"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = result.choices?.[0]?.message?.content;
    const parsed = typeof content === "string" ? parseJson(content) : null;
    if (!parsed) return base;

    return {
      subject: clean(parsed.subject || base.subject, 80),
      intro: clean(parsed.intro || base.intro, 180),
      message: clean(parsed.message || base.message, 300),
      ctaLabel: clean(parsed.ctaLabel || base.ctaLabel, 32),
    };
  } catch (error) {
    console.warn("[EmailAI] Fallback determinístico usado:", error instanceof Error ? error.message : error);
    return base;
  }
}

export function getEmailCopyFallback(kind: DynamicEmailContext["kind"]): DynamicEmailCopy {
  return fallback(kind);
}
