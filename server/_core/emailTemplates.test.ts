import { describe, expect, it } from "vitest";
import { generateEmailHTML } from "./emailTemplates";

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
