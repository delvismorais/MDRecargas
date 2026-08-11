const SITE_URL = "https://recargas.morasio.shop";

function clean(text: string) {
  return text.toLocaleLowerCase("pt-AO").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function money(value: number | null | undefined) {
  return `${((value || 0) / 100).toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kz`;
}

function productLine(product: any) {
  const category = product.categoryName ? ` · ${product.categoryName}` : "";
  const bonus = product.bonus ? ` · Bónus: ${product.bonus}` : "";
  return `- **${product.name}** — ${money(product.price)}${category}${bonus}`;
}

export async function getAssistantFallbackReply(message: string) {
  const query = clean(message);
  const isOrderQuestion = /(pedido|rastre|acompanhar|estado.*compra)/.test(query);
  const isPaymentQuestion = /(pagamento|pagar|express|paypay|unitel|iban|comprovativo)/.test(query);
  const isBlogQuestion = /(blog|artigo|noticia|novidade|dica|guia)/.test(query);
  const isPromotionQuestion = /(promoc|oferta|desconto|campanha)/.test(query);

  if (isOrderQuestion) {
    return {
      reply: `Para proteger os seus dados, acompanhe o pedido por aqui: **${SITE_URL}/acompanhar-pedido**. Tenha o número do pedido e os dados usados na compra. Se houver urgência, fale com a equipa pelo WhatsApp: **+244 973 929 712**.`,
      source: "tracking",
    };
  }

  if (isPaymentQuestion) {
    return {
      reply: "No checkout pode escolher **Express**, **PayPay AO**, **Unitel Money** ou transferência bancária. Depois de pagar, envie o comprovativo no próprio pedido para a equipa confirmar. Se quiser, diga qual método pretende usar e eu explico o próximo passo.",
      source: "payments",
    };
  }

  try {
    const { getActiveProducts, getActiveBanners, getDb } = await import("../db");
    const products = await getActiveProducts();

    if (isBlogQuestion) {
      const db = await getDb();
      if (db) {
        const { blogPosts } = await import("../../drizzle/schema");
        const { desc, eq } = await import("drizzle-orm");
        const posts = await db.select().from(blogPosts).where(eq(blogPosts.isPublished, 1)).orderBy(desc(blogPosts.createdAt)).limit(3);
        if (posts.length) {
          return { reply: `Estas são as novidades mais recentes do blog:\n${posts.map((post: any) => `- **${post.title}** — ${SITE_URL}/blog/post/${post.slug}`).join("\n")}\n\nVeja mais em **${SITE_URL}/blog**.`, source: "blog" };
        }
      }
      return { reply: `O blog está em **${SITE_URL}/blog**. Lá encontra guias, dicas e novidades para jogos e recargas.`, source: "blog" };
    }

    if (isPromotionQuestion) {
      const banners = await getActiveBanners();
      if (banners.length) {
        return { reply: `As campanhas ativas no momento são:\n${banners.slice(0, 3).map((banner: any) => `- **${banner.title}**${banner.description ? ` — ${banner.description}` : ""}`).join("\n")}\n\nVeja as ofertas e produtos em **${SITE_URL}/produtos**.`, source: "banners" };
      }
    }

    const meaningfulTokens = query.split(/\s+/).filter((token) => token.length > 2 && !["qual", "quais", "como", "para", "sobre", "quero", "preciso", "tem", "voces", "recarga", "jogo"].includes(token));
    const matches = products.filter((product: any) => {
      const haystack = clean(`${product.name} ${product.categoryName || ""} ${product.description || ""} ${product.shortDescription || ""}`);
      return meaningfulTokens.some((token) => haystack.includes(token));
    });

    if (matches.length) {
      return { reply: `Encontrei estas opções atuais no catálogo:\n${matches.slice(0, 5).map(productLine).join("\n")}\n\nQuer que eu indique qual opção escolher?`, source: "catalog" };
    }

    if (/(produto|catalogo|jogos|disponivel|disponibilidade|preco)/.test(query)) {
      const categories = Array.from(new Set(products.map((product: any) => product.categoryName).filter(Boolean))).slice(0, 8);
      return { reply: `Temos **${products.length} produtos ativos** no catálogo. As categorias atuais incluem: **${categories.join(", ")}**. Diga o nome do jogo ou veja todas as opções em **${SITE_URL}/produtos**.`, source: "catalog" };
    }

    return { reply: `Posso ajudar a encontrar uma recarga, explicar pagamentos, mostrar promoções atuais ou orientar o acompanhamento do pedido. Neste momento há **${products.length} produtos ativos** no catálogo. Qual jogo ou assunto procura?`, source: "catalog" };
  } catch (error) {
    console.error("[CHAT] Fallback dinâmico indisponível:", error);
    return { reply: `Posso ajudar com produtos, pagamentos, promoções e pedidos. Veja o catálogo em **${SITE_URL}/produtos** ou fale com a equipa pelo WhatsApp: **+244 973 929 712**.`, source: "generic" };
  }
}
