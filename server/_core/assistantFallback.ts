const SITE_URL = "https://recargas.morasio.online";

const STOP_WORDS = new Set([
  "a", "ao", "aos", "as", "com", "como", "da", "das", "de", "do", "dos", "e", "em", "esta", "este", "eu", "me", "minha", "meu", "na", "no", "o", "os", "para", "por", "pra", "preciso", "qual", "quais", "quanto", "quero", "recarga", "recargas", "se", "tem", "tenho", "um", "uma", "valor", "voces", "vocês", "jogo", "jogos", "custa", "custo", "preco", "preços",
]);

function clean(text: string) {
  return text.toLocaleLowerCase("pt-AO").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function money(value: number | null | undefined) {
  return `${((value || 0) / 100).toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kz`;
}

function getTokens(value: string) {
  return clean(value).split(/\s+/).filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function productScore(product: any, query: string, tokens: string[]) {
  const name = clean(product.name || "");
  const searchable = clean(`${product.name || ""} ${product.slug || ""} ${product.categoryName || ""} ${product.subCategory || ""} ${product.description || ""} ${product.shortDescription || ""} ${product.bonus || ""}`);
  let score = 0;

  if (name && query.includes(name)) score += 12;
  for (const token of tokens) {
    if (name.includes(token)) score += 6;
    else if (clean(product.categoryName || "").includes(token)) score += 4;
    else if (searchable.includes(token)) score += 2;
  }

  return score;
}

function productLine(product: any, variants: any[] = []) {
  const category = product.categoryName ? ` · ${product.categoryName}` : "";
  const bonus = product.bonus ? ` · Bónus: ${product.bonus}` : "";
  const price = product.isDynamic && variants.length
    ? `a partir de ${money(variants[0].price)}`
    : money(product.price);
  return `- **${product.name}** — ${price}${category}${bonus}`;
}

async function getProductVariants(productIds: number[]) {
  if (!productIds.length) return [];
  try {
    const { getDb } = await import("../db");
    const db = await getDb();
    if (!db) return [];
    const { productVariants } = await import("../../drizzle/schema");
    const { and, asc, eq, inArray } = await import("drizzle-orm");
    return await db.select().from(productVariants)
      .where(and(inArray(productVariants.productId, productIds), eq(productVariants.isActive, 1)))
      .orderBy(asc(productVariants.sortOrder));
  } catch (error) {
    console.error("[CHAT] Não foi possível carregar variantes do catálogo:", error);
    return [];
  }
}

function paymentReply() {
  return [
    "Para pagar uma recarga, siga estes passos:",
    "- No checkout, escolha **Express**, **PayPay AO**, **Unitel Money** ou transferência por **IBAN**.",
    "- Efetue o pagamento com o valor exato do pedido.",
    "- Envie o comprovativo no próprio pedido para a equipa confirmar.",
    "- A recarga digital é processada após a confirmação do pagamento.",
    "\nDiga qual método pretende usar e eu explico o próximo passo.",
  ].join("\n");
}

export async function getAssistantFallbackReply(message: string) {
  const query = clean(message);
  const isGreeting = /^(ola|oi|e ai|eya|bom dia|boa tarde|boa noite|tudo bem|como esta|como estao|salve|hey)$/.test(query);
  const isOrderQuestion = /(pedido|rastre|acompanhar|estado compra|status compra)/.test(query);
  const isPaymentQuestion = /(pagamento|pagar|express|paypay|unitel|iban|comprovativo|transferencia)/.test(query);
  const isBlogQuestion = /(blog|artigo|noticia|novidade|dica|guia)/.test(query);
  const isPromotionQuestion = /(promoc|oferta|desconto|campanha|bonus)/.test(query);
  const isDeliveryQuestion = /(entrega|demora|prazo|receber|processamento)/.test(query);
  const isAccountQuestion = /(conta|perfil|registo|registr|login|entrar)/.test(query);
  const isPointsQuestion = /(ponto|fidelidade)/.test(query);
  const isAffiliateQuestion = /(afiliad|comissao|comissao)/.test(query);
  const isRefundQuestion = /(reembolso|devolucao|cancelar|cancelamento)/.test(query);
  const isHumanQuestion = /(humano|pessoa|atendente|operador|whatsapp|falar com)/.test(query);

  if (isGreeting) {
    return {
      reply: "Olá! Sou o Assistente MD da **MD Recargas**. Posso ajudar a encontrar uma recarga, confirmar preços, explicar pagamentos ou acompanhar um pedido. O que procura hoje?",
      source: "greeting",
    };
  }
  if (isHumanQuestion) {
    return { reply: "Para falar diretamente com a equipa MD Recargas, use o WhatsApp: **+244 973 929 712**. Se já tiver um pedido, envie também o respetivo número.", source: "support" };
  }
  if (isOrderQuestion) {
    return {
      reply: `Acompanhe o pedido por aqui: **${SITE_URL}/acompanhar-pedido**. Informe o número do pedido e os dados usados na compra. Para segurança, não envie comprovativos nem dados pessoais pelo chat. Se precisar de ajuda, fale com a equipa pelo WhatsApp: **+244 973 929 712**.`,
      source: "tracking",
    };
  }
  if (isPaymentQuestion) return { reply: paymentReply(), source: "payments" };
  if (isDeliveryQuestion) {
    return { reply: "As recargas digitais são processadas após a confirmação do pagamento. Envie o comprovativo no pedido e acompanhe o estado em **/acompanhar-pedido**. Se o prazo normal já tiver passado, envie o número do pedido pelo WhatsApp **+244 973 929 712**.", source: "delivery" };
  }
  if (isAccountQuestion) {
    return { reply: `Pode criar ou aceder à sua conta em **${SITE_URL}/login**. No perfil pode guardar os seus IDs de jogo, rever pedidos e acompanhar benefícios disponíveis.`, source: "account" };
  }
  if (isPointsQuestion) {
    return { reply: "O programa de pontos acumula benefícios em compras confirmadas. Para consultar o seu saldo e as opções disponíveis, entre no seu perfil em **/perfil**.", source: "points" };
  }
  if (isAffiliateQuestion) {
    return { reply: "O programa de afiliados permite partilhar o seu código e acompanhar comissões pelo perfil. Entre em **/perfil** e abra a área de afiliado para ver o seu código e saldo.", source: "affiliate" };
  }
  if (isRefundQuestion) {
    return { reply: "Produtos digitais exigem confirmação antes da entrega e normalmente não podem ser devolvidos depois de processados. Para analisar um pagamento duplicado, erro ou pedido ainda pendente, contacte a equipa com o número do pedido pelo WhatsApp **+244 973 929 712**.", source: "policy" };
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
        return { reply: `As campanhas ativas no momento são:\n${banners.slice(0, 3).map((banner: any) => `- **${banner.title}**${banner.description ? ` — ${banner.description}` : ""}`).join("\n")}\n\nVeja os produtos em **${SITE_URL}/produtos**.`, source: "banners" };
      }
    }

    const tokens = getTokens(message);
    const matches = products
      .map((product: any) => ({ product, score: productScore(product, query, tokens) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(({ product }) => product);

    if (matches.length) {
      const variants = await getProductVariants(matches.map((product: any) => product.id));
      const variantsByProduct = new Map<number, any[]>();
      for (const variant of variants) {
        variantsByProduct.set(variant.productId, [...(variantsByProduct.get(variant.productId) || []), variant]);
      }

      const exactProduct = matches[0];
      const exactVariants = variantsByProduct.get(exactProduct.id) || [];
      const details = [productLine(exactProduct, exactVariants)];
      if (exactVariants.length) {
        details.push(`  Opções: ${exactVariants.slice(0, 4).map((variant: any) => `**${variant.name}** (${money(variant.price)})`).join(" · ")}`);
      }
      if (matches.length > 1) {
        details.push(...matches.slice(1).map((product: any) => productLine(product, variantsByProduct.get(product.id) || [])));
      }

      return {
        reply: `Encontrei no catálogo atual:\n${details.join("\n")}\n\nPode abrir **${SITE_URL}/produtos** para escolher a variante e concluir a compra.`,
        source: "catalog",
      };
    }

    if (/(produto|catalogo|jogos|disponivel|disponibilidade|preco|valor|custa)/.test(query)) {
      if (!products.length) {
        return { reply: "O catálogo está a ser atualizado neste momento. Abra **/produtos** novamente dentro de alguns instantes ou peça ajuda pelo WhatsApp **+244 973 929 712**.", source: "catalog" };
      }
      const categories = Array.from(new Set(products.map((product: any) => product.categoryName).filter(Boolean))).slice(0, 8);
      return { reply: `Tenho **${products.length} produtos ativos**. As categorias atuais incluem: **${categories.join(", ")}**. Diga o nome do jogo, a moeda ou a categoria — por exemplo: “Quanto custa Free Fire?” — e eu procuro a opção exata.`, source: "catalog" };
    }

    return {
      reply: `Posso responder de forma específica sobre recargas, preços, variantes, pagamentos, campanhas e pedidos. Diga o nome do jogo ou a sua dúvida — por exemplo: **“Quanto custa Free Fire?”**, **“Quais promoções estão ativas?”** ou **“Como acompanho o pedido?”**.`,
      source: "guide",
    };
  } catch (error) {
    console.error("[CHAT] Fallback dinâmico indisponível:", error);
    return { reply: `Não consegui consultar o catálogo agora. Pode abrir **${SITE_URL}/produtos** ou falar com a equipa pelo WhatsApp: **+244 973 929 712**.`, source: "generic" };
  }
}
