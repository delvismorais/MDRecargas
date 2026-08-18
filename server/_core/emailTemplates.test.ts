import { describe, expect, it } from "vitest";
import { generateEmailHTML, renderGeneratedMarketingCampaignHTML } from "./emailTemplates";

describe("template de e-mail MD Recargas", () => {
  it("renderiza a imagem real do produto quando productImage está disponível", () => {
    const productImage = "https://recargas.morasio.shop/uploads/ff_diamantes_100.png";

    const html = generateEmailHTML({
      customerName: "Cliente de teste",
      orderNumber: "MDTEST100",
      status: "paid",
      totalAmount: 10000,
      paymentMethod: "express",
      items: [{
        productName: "100 Diamantes Free Fire",
        gameName: "Free Fire",
        productPrice: 10000,
        quantity: 1,
        productImage,
      }],
    });

    expect(html).toContain(`src="${productImage}"`);
    expect(html).toContain("100 Diamantes Free Fire");
  });

  it("renderiza o HTML gerado pela IA com tokens controlados e remove scripts", () => {
    const html = renderGeneratedMarketingCampaignHTML({
      recipientName: "Jogador MD",
      subject: "Novidade gamer",
      preheader: "Uma novidade para a sua próxima partida.",
      body: "Confira as novidades confirmadas.",
      ctaLabel: "Ver catálogo",
      ctaUrl: "https://recargas.morasio.shop/produtos",
      heroImageUrl: "/images/md-hero-recharge.jpg",
      secondaryImageUrl: "/games/free-fire.jpg",
    }, '<html><body><h1>{{subject}}</h1><p>{{body}}</p><a href="{{ctaUrl}}">{{ctaLabel}}</a><script>alert(1)</script></body></html>');

    expect(html).toContain("Novidade gamer");
    expect(html).toContain("Confira as novidades confirmadas.");
    expect(html).toContain("https://recargas.morasio.shop/produtos");
    expect(html).not.toContain("<script");
  });

  it("usa o template padrão quando a IA não retorna HTML", () => {
    const html = renderGeneratedMarketingCampaignHTML({
      subject: "Campanha de teste",
      preheader: "Preview",
      body: "Mensagem de teste",
      ctaLabel: "Abrir loja",
    });

    expect(html).toContain("Campanha de teste");
    expect(html).toContain("MD RECARGAS");
  });

  it("aceita caminhos relativos de imagens guardadas no catálogo", () => {
    const html = generateEmailHTML({
      customerName: "Cliente de teste",
      orderNumber: "MDTEST101",
      status: "pending",
      totalAmount: 10000,
      paymentMethod: "unitel",
      items: [{
        productName: "Produto de teste",
        productPrice: 10000,
        quantity: 1,
        productImage: "/uploads/ff_diamantes_100.png",
      }],
    });

    expect(html).toContain("https://recargas.morasio.shop/uploads/ff_diamantes_100.png");
  });
});
