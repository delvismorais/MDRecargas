import { invokeLLM, isLLMConfigured } from "./llm";

export type MarketingAudience = "affiliate" | "marketing";

export interface MarketingDraftInput {
  audience: MarketingAudience;
  objective: string;
  offer?: string;
  product?: string;
  tone: string;
  language: string;
  recipientName?: string;
  affiliateCode?: string;
}

export interface MarketingDraft {
  subject: string;
  preheader: string;
  body: string;
  ctaLabel: string;
}

function fallback(input: MarketingDraftInput): MarketingDraft {
  const greeting = input.recipientName ? `Olá, ${input.recipientName}!` : "Olá!";
  const audienceLine = input.audience === "affiliate"
    ? "Temos uma atualização importante para o programa de afiliados MD Recargas."
    : "Temos novidades na MD Recargas para você.";
  const offerLine = input.offer?.trim() ? ` ${input.offer.trim()}` : "";
  return {
    subject: input.audience === "affiliate" ? "Atualização para afiliados MD Recargas" : "Novidades da MD Recargas",
    preheader: input.objective.trim().slice(0, 140) || "Confira as novidades da MD Recargas.",
    body: `${greeting}\n\n${audienceLine}${offerLine}\n\n${input.objective.trim() || "Confira as novidades e escolha a sua próxima recarga."}`,
    ctaLabel: input.audience === "affiliate" ? "Abrir área de afiliado" : "Visitar a loja",
  };
}

function parseJson(content: string): Partial<MarketingDraft> | null {
  const cleaned = content.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    const value = JSON.parse(cleaned);
    return value && typeof value === "object" ? value : null;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const value = JSON.parse(match[0]);
      return value && typeof value === "object" ? value : null;
    } catch {
      return null;
    }
  }
}

function limit(value: unknown, max: number, fallbackValue: string) {
  const result = String(value || fallbackValue).replace(/[<>]/g, "").trim();
  return result.slice(0, max);
}

export async function generateMarketingDraft(input: MarketingDraftInput): Promise<MarketingDraft> {
  const base = fallback(input);
  if (!isLLMConfigured()) return base;
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Você escreve campanhas profissionais para a MD Recargas, uma loja angolana de recargas digitais. Responda exclusivamente em JSON válido com subject, preheader, body e ctaLabel. Escreva em português de Angola. Não invente preços, descontos, datas, saldos, comissões, links ou condições. Use somente os factos fornecidos pelo administrador. Não peça dados sensíveis. Seja claro, comercial e curto; body deve ter no máximo 900 caracteres.",
        },
        { role: "user", content: JSON.stringify(input) },
      ],
      maxTokens: 1100,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "md_marketing_draft",
          strict: true,
          schema: {
            type: "object",
            properties: {
              subject: { type: "string" },
              preheader: { type: "string" },
              body: { type: "string" },
              ctaLabel: { type: "string" },
            },
            required: ["subject", "preheader", "body", "ctaLabel"],
            additionalProperties: false,
          },
        },
      },
    });
    const content = response.choices?.[0]?.message?.content;
    const parsed = typeof content === "string" ? parseJson(content) : null;
    if (!parsed) return base;
    return {
      subject: limit(parsed.subject, 90, base.subject),
      preheader: limit(parsed.preheader, 160, base.preheader),
      body: limit(parsed.body, 900, base.body),
      ctaLabel: limit(parsed.ctaLabel, 40, base.ctaLabel),
    };
  } catch (error) {
    console.warn("[MarketingAI] Fallback determinístico usado:", error instanceof Error ? error.message : error);
    return base;
  }
}
