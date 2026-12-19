import { describe, expect, it } from "vitest";
import { generateAccountWelcomeHTML, generateAccountWelcomeText, generateEmailHTML, generateEmailText, generateInvoiceEmailHTML, generateNewsletterWelcomeHTML, generateNewsletterWelcomeText, generateAffiliateEmailHTML, generateMarketingCampaignHTML, renderGeneratedMarketingCampaignHTML } from "./emailTemplates";

describe("template de e-mail MD Recargas", () => {
  it("renderiza a imagem real do produto quando productImage está disponível", () => {
    const productImage = "https://recargas.morasio.online/uploads/ff_diamantes_100.png";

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
    expect(html).toContain("class=\"order-meta\"");
    expect(html).not.toContain("</style>\n  </style>");
  });

  it("preserva IDs distintos por unidade no texto e na fatura HTML", () => {
    const items = [
      { productName: "100 Diamantes Free Fire", gameName: "Free Fire", productPrice: 134000, quantity: 1, playerId: "FF-111", playerNickname: "ContaUm" },
      { productName: "100 Diamantes Free Fire", gameName: "Free Fire", productPrice: 134000, quantity: 1, playerId: "FF-222", playerNickname: "ContaDois" },
    ];

    const text = generateEmailText({
      customerName: "Cliente de teste",
      orderNumber: "MDTEST102",
      status: "paid",
      totalAmount: 268000,
      paymentMethod: "express",
      items,
    });
    const invoiceHtml = generateInvoiceEmailHTML({
      customerName: "Cliente de teste",
      orderNumber: "MDTEST102",
      status: "paid",
      totalAmount: 268000,
      paymentMethod: "express",
      items,
    });

    expect(text).toContain("ID: FF-111");
    expect(text).toContain("Nickname: ContaUm");
    expect(text).toContain("ID: FF-222");
    expect(text).toContain("Nickname: ContaDois");
    expect(invoiceHtml).toContain("ID: FF-111");
    expect(invoiceHtml).toContain("ContaUm");
    expect(invoiceHtml).toContain("ID: FF-222");
    expect(invoiceHtml).toContain("ContaDois");
  });

  it("gera o e-mail automático de boas-vindas da newsletter", () => {
    const text = generateNewsletterWelcomeText("Jogador MD");
    const html = generateNewsletterWelcomeHTML("Jogador MD");

    expect(text).toContain("Olá, Jogador MD!");
    expect(text).toContain("INSCRIÇÃO CONFIRMADA");
    expect(html).toContain("Bem-vindo à MD Recargas, Jogador MD.");
    expect(html).toContain("https://recargas.morasio.online/produtos");
    expect(html).not.toContain("<script");
  });

  it("gera boas-vindas de conta em português e escapa o nome no HTML", () => {
    const name = "Ana <script>alert('x')</script>";
    const text = generateAccountWelcomeText(name);
    const html = generateAccountWelcomeHTML(name);

    expect(text).toContain(`Olá, ${name}!`);
    expect(text).toContain("A sua conta foi criada com sucesso.");
    expect(html).toContain("lang=\"pt-AO\"");
    expect(html).toContain("https://recargas.morasio.online/produtos");
    expect(html).toContain("https://recargas.morasio.online/login");
    expect(html).toContain("Ana &lt;script&gt;alert(&#039;x&#039;)&lt;/script&gt;");
    expect(html).not.toContain("<script>");
    expect(text).not.toContain("newsletter");
    expect(html).not.toContain("newsletter");
  });

  it("renderiza o HTML gerado pela IA com tokens controlados e remove scripts", () => {
    const html = renderGeneratedMarketingCampaignHTML({
      recipientName: "Jogador MD",
      subject: "Novidade gamer",
      preheader: "Uma novidade para a sua próxima partida.",
      body: "Confira as novidades confirmadas.",
      ctaLabel: "Ver catálogo",
      ctaUrl: "https://recargas.morasio.online/produtos",
      heroImageUrl: "/images/md-hero-recharge.jpg",
      secondaryImageUrl: "/games/free-fire.jpg",
    }, '<html><body><h1>{{subject}}</h1><p>{{body}}</p><a href="{{ctaUrl}}">{{ctaLabel}}</a><script>alert(1)</script></body></html>');

    expect(html).toContain("Novidade gamer");
    expect(html).toContain("Confira as novidades confirmadas.");
    expect(html).toContain("https://recargas.morasio.online/produtos");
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
    expect(html).toContain("campaign-shell");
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

    expect(html).toContain("https://recargas.morasio.online/uploads/ff_diamantes_100.png");
  });
  it("usa o logótipo oficial actual em todas as famílias de e-mail", () => {
    const logo = "https://recargas.morasio.online/MDLogo-natal.png";
    const orderData = {
      customerName: "Cliente MD",
      orderNumber: "MD-BRAND-001",
      status: "paid",
      totalAmount: 125000,
      paymentMethod: "express",
    };
    const templates = [
      generateEmailHTML(orderData),
      generateInvoiceEmailHTML(orderData),
      generateAccountWelcomeHTML("Cliente MD"),
      generateNewsletterWelcomeHTML("Cliente MD"),
      generateAffiliateEmailHTML({ recipientName: "Afiliado MD", kind: "welcome" }),
      generateMarketingCampaignHTML({ subject: "Novidades MD", body: "Novidades da loja.", ctaLabel: "Ver catálogo" }),
    ];

    for (const html of templates) {
      expect(html).toContain(logo);
      expect(html).not.toContain("https://recargas.morasio.online/logo.png");
    }
  });

});
