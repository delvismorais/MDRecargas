import { beforeEach, describe, expect, it, vi } from "vitest";

const getActiveProducts = vi.fn();
const getActiveBanners = vi.fn();
const getDb = vi.fn();

vi.mock("../db", () => ({ getActiveProducts, getActiveBanners, getDb }));

import { getAssistantFallbackReply } from "./assistantFallback";

describe("fallback do Assistente MD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getActiveBanners.mockResolvedValue([]);
    getDb.mockResolvedValue(null);
    getActiveProducts.mockResolvedValue([
      {
        id: 1,
        name: "Free Fire Diamantes",
        slug: "free-fire-diamantes",
        categoryName: "Free Fire",
        description: "Recarga de diamantes para Free Fire",
        shortDescription: "Diamantes rápidos",
        price: 50000,
        bonus: "Entrega digital",
        isDynamic: 0,
      },
      {
        id: 2,
        name: "PlayStation Gift Card",
        slug: "playstation-gift-card",
        categoryName: "PlayStation",
        description: "Cartão digital PlayStation",
        shortDescription: "Saldo PSN",
        price: 150000,
        bonus: null,
        isDynamic: 0,
      },
    ]);
  });

  it("responde com passos específicos de pagamento", async () => {
    const result = await getAssistantFallbackReply("Como faço o pagamento por Unitel Money?");

    expect(result.source).toBe("payments");
    expect(result.reply).toContain("Unitel Money");
    expect(result.reply).toContain("comprovativo");
  });

  it("encontra produto e preço quando o cliente pergunta pelo jogo", async () => {
    const result = await getAssistantFallbackReply("Quanto custa a recarga de Free Fire?");

    expect(result.source).toBe("catalog");
    expect(result.reply).toContain("Free Fire Diamantes");
    expect(result.reply).toContain("500,00 Kz");
    expect(result.reply).not.toContain("Qual jogo ou assunto procura?");
  });

  it("encontra uma categoria pelo nome informado", async () => {
    const result = await getAssistantFallbackReply("Tem PlayStation?");

    expect(result.source).toBe("catalog");
    expect(result.reply).toContain("PlayStation Gift Card");
  });

  it("responde naturalmente a uma saudação simples sem consultar o catálogo", async () => {
    const result = await getAssistantFallbackReply("Olá");

    expect(result.source).toBe("greeting");
    expect(result.reply).toContain("Olá!");
    expect(result.reply).toContain("MD Recargas");
    expect(getActiveProducts).not.toHaveBeenCalled();
  });
});
