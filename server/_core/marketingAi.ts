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
  prompt?: string;
}

export interface MarketingDraft {
  subject: string;
  preheader: string;
  body: string;
  ctaLabel: string;
  html: string;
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
    html: "",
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
  const result = String(value || fallbackValue).trim();
  return result.slice(0, max);
}

function cleanGeneratedHtml(value: unknown): string {
  const raw = String(value || "").replace(/^```html?/i, "").replace(/```$/i, "").trim();
  if (!raw) return "";
  return raw
    .slice(0, 36000)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?(iframe|object|embed|form|input|button|textarea|select)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/(?:href|src)\s*=\s*(?:"|')\s*javascript:[^"']*(?:"|')/gi, 'href="#"')
    .replace(/(?:href|src)\s*=\s*(?:"|')\s*data:[^"']*(?:"|')/gi, 'src="#"');
}

export async function generateMarketingDraft(input: MarketingDraftInput): Promise<MarketingDraft> {
  const base = fallback(input);
  if (!isLLMConfigured()) return base;
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "Você é o diretor criativo de e-mail da MD Recargas, uma loja angolana de recargas digitais. Responda exclusivamente em JSON válido com subject, preheader, body, ctaLabel e html. Escreva em português de Angola, com copy profissional, variada e coerente com um visual gamer premium em preto, dourado #f5b721, vermelho #ee3c2d e branco. O html deve ser um e-mail completo, responsivo e compatível com clientes de e-mail, usando tabelas inline, sem JavaScript, sem formulários e sem recursos externos além de imagens HTTPS. Use estes tokens exatamente quando forem necessários: {{recipientName}}, {{subject}}, {{preheader}}, {{body}}, {{ctaLabel}}, {{ctaUrl}}, {{heroImageUrl}}, {{secondaryImageUrl}}, {{logoUrl}}. Não invente preços, descontos, datas, saldos, comissões, links ou condições. Use somente os factos fornecidos pelo administrador. Considere também o prompt personalizado recebido no campo prompt, desde que ele não contradiga estas regras de segurança. Não peça dados sensíveis. O body deve ter no máximo 900 caracteres e o html no máximo 36000 caracteres.",
        },
        { role: "user", content: JSON.stringify(input) },
      ],
      maxTokens: 3800,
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
              html: { type: "string" },
            },
            required: ["subject", "preheader", "body", "ctaLabel", "html"],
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
      html: cleanGeneratedHtml(parsed.html),
    };
  } catch (error) {
    console.warn("[MarketingAI] Fallback determinístico usado:", error instanceof Error ? error.message : error);
    return base;
  }
}
