export interface EmailTemplateItem {
  productName?: string;
  name?: string;
  gameName?: string;
  quantity: number;
  productPrice?: number;
  price?: number;
  productImage?: string | null;
  imageUrl?: string | null;
  playerId?: string | null;
  playerNickname?: string | null;
  productSubtype?: string | null;
  categoryType?: string | null;
}

export interface EmailTemplateData {
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  trackingUrl?: string | null;
  orderNumber: string;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  paymentReference?: string | null;
  deliveryAddress?: string | null;
  deliveryDate?: string | Date | null;
  items?: EmailTemplateItem[];
  customSubject?: string | null;
  customIntro?: string | null;
  customMessage?: string | null;
  customCtaLabel?: string | null;
}

const SITE_URL = "https://recargas.morasio.online";
const BRAND_LOGO_URL = `${SITE_URL}/logo.png`;
const HERO_IMAGE_URL = `${SITE_URL}/images/md-hero-recharge.jpg`;

const STATUS: Record<string, { label: string; accent: string; description: string }> = {
  pending: {
    label: "AGUARDANDO PAGAMENTO",
    accent: "#f5b721",
    description: "O seu pedido está reservado. Faça o pagamento e envie o comprovativo para avançarmos.",
  },
  paid: {
    label: "PAGAMENTO CONFIRMADO",
    accent: "#27c78a",
    description: "O pagamento foi identificado. A sua recarga entra agora na fila de processamento.",
  },
  processing: {
    label: "RECARGA EM PROCESSAMENTO",
    accent: "#55b8ff",
    description: "A nossa equipa está a processar o seu pedido. Não precisa realizar nenhuma ação adicional.",
  },
  completed: {
    label: "PEDIDO CONCLUÍDO",
    accent: "#f5b721",
    description: "A entrega foi concluída. Obrigado por escolher a MD Recargas para a sua próxima jogada.",
  },
  cancelled: {
    label: "PEDIDO CANCELADO",
    accent: "#ee3c2d",
    description: "O pedido foi cancelado. Caso tenha dúvidas, fale com a nossa equipa de suporte.",
  },
  refunded: {
    label: "PEDIDO REEMBOLSADO",
    accent: "#ee3c2d",
    description: "O pedido foi reembolsado. A nossa equipa está disponível caso precise de apoio.",
  },
};

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeImageUrl(value?: string | null): string {
  const candidate = value?.trim();
  if (!candidate) return BRAND_LOGO_URL;

  try {
    const url = new URL(candidate, SITE_URL);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : BRAND_LOGO_URL;
  } catch {
    return BRAND_LOGO_URL;
  }
}

function formatPrice(value: number | undefined): string {
  return (Number(value || 0) / 100).toLocaleString("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 2,
  });
}

function humanizePaymentMethod(method: string): string {
  const labels: Record<string, string> = {
    express: "Multicaixa Express",
    paypay: "PayPay",
    unitel: "Unitel Money",
    iban_bai: "Transferência IBAN — BAI",
    iban_bfa: "Transferência IBAN — BFA",
    presencial: "Pagamento presencial",
    whatsapp: "Atendimento via WhatsApp",
  };
  return labels[method] || method.replace(/_/g, " ");
}

function itemName(item: EmailTemplateItem): string {
  return item.productName || item.name || item.gameName || "Produto MD Recargas";
}

function itemPrice(item: EmailTemplateItem): number {
  return Number(item.productPrice ?? item.price ?? 0);
}

export function generateEmailSubject(status: string, orderNumber: string, customSubject?: string | null): string {
  if (customSubject?.trim()) return `${customSubject.trim().slice(0, 80)} | MD Recargas`;
  const label = STATUS[status]?.label || "ATUALIZAÇÃO DO PEDIDO";
  return `${label} — Pedido #${orderNumber} | MD Recargas`;
}

export function generateNewsletterWelcomeText(name?: string | null): string {
  const recipient = name?.trim() || "jogador";
  return [
    "MD RECARGAS",
    "INSCRIÇÃO CONFIRMADA",
    "",
    `Olá, ${recipient}!`,
    "A sua inscrição na newsletter da MD Recargas foi confirmada.",
    "Vai receber novidades, promoções e recargas em destaque diretamente no seu e-mail.",
    "",
    `Visite a loja: ${SITE_URL}/produtos`,
    "",
    "Obrigado por fazer parte da comunidade MD Recargas.",
    "Suporte: recargas@morasio.online | WhatsApp: +244 973 929 712",
  ].join("\n");
}

export function generateNewsletterWelcomeHTML(name?: string | null): string {
  const recipient = escapeHtml(name?.trim() || "jogador");
  const logo = escapeHtml(BRAND_LOGO_URL);
  const productsUrl = `${SITE_URL}/produtos`;
  return `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <style>@media only screen and (max-width:620px){.newsletter-shell{width:100%!important}.newsletter-pad{padding-left:20px!important;padding-right:20px!important}.newsletter-title{font-size:25px!important;line-height:31px!important}}</style>
  <title>Inscrição confirmada | MD Recargas</title>
</head>
<body style="margin:0;padding:0;background:#ebe8e0;font-family:Arial,sans-serif;color:#202022;">
  <span style="display:none!important;font-size:1px;line-height:1px;color:#ebe8e0;max-height:0;max-width:0;opacity:0;overflow:hidden;">A sua inscrição na newsletter da MD Recargas foi confirmada.</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:#ebe8e0;">
    <tr><td align="center" style="padding:28px 12px 40px;">
      <table role="presentation" class="newsletter-shell" width="620" cellpadding="0" cellspacing="0" border="0" style="width:620px;max-width:100%;background:#171717;border:1px solid #2d2d2d;border-radius:14px;overflow:hidden;">
        <tr><td style="padding:28px 30px 18px;text-align:center;background:#111116;">
          <img src="${logo}" alt="MD Recargas" width="190" style="display:inline-block;max-width:70%;height:auto;" />
        </td></tr>
        <tr><td class="newsletter-pad" style="padding:34px 30px 38px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;color:#f5b721;">Inscrição confirmada</p>
          <h1 class="newsletter-title" style="margin:0 0 16px;font-size:28px;line-height:34px;color:#fbfaf6;">Bem-vindo à MD Recargas, ${recipient}.</h1>
          <p style="margin:0 0 14px;font-size:15px;line-height:24px;color:#d9d7df;">A sua inscrição foi confirmada com sucesso.</p>
          <p style="margin:0 0 26px;font-size:14px;line-height:22px;color:#aaa9b1;">A partir de agora, poderá receber novidades, promoções e recargas em destaque diretamente no seu e-mail.</p>
          <a href="${productsUrl}" style="display:inline-block;padding:14px 20px;border-radius:7px;background:#f5b721;color:#171717;text-decoration:none;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;">Ver produtos</a>
        </td></tr>
        <tr><td style="padding:18px 30px;border-top:1px solid #303038;text-align:center;font-size:11px;line-height:18px;color:#8f8f98;">MD Recargas · recargas@morasio.online · WhatsApp +244 973 929 712</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function generateAccountWelcomeText(name?: string | null): string {
  const recipient = name?.trim() || "jogador";
  return [
    "MD RECARGAS",
    "A SUA CONTA ESTÁ PRONTA",
    "",
    `Olá, ${recipient}!`,
    "Seja muito bem-vindo à MD Recargas. A sua conta foi criada com sucesso.",
    "Agora pode explorar recargas, gift cards e outros produtos digitais, e acompanhar os seus pedidos pela sua conta.",
    "",
    `Explore a loja: ${SITE_URL}/produtos`,
    `Aceda à sua conta: ${SITE_URL}/login`,
    "",
    "Se precisar de ajuda, fale connosco: recargas@morasio.online | WhatsApp: +244 973 929 712",
    "Obrigado por escolher a MD Recargas.",
  ].join("\n");
}

export function generateAccountWelcomeHTML(name?: string | null): string {
  const recipient = escapeHtml(name?.trim() || "jogador");
  const logo = escapeHtml(BRAND_LOGO_URL);
  const productsUrl = `${SITE_URL}/produtos`;
  const accountUrl = `${SITE_URL}/login`;

  return `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Bem-vindo à MD Recargas</title>
</head>
<body style="margin:0;padding:0;background:#0d0d10;font-family:Arial,sans-serif;color:#fbfaf6;">
  <span style="display:none!important;font-size:1px;line-height:1px;color:#0d0d10;max-height:0;max-width:0;opacity:0;overflow:hidden;">A sua conta MD Recargas está pronta. Explore recargas e produtos digitais.</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:#0d0d10;">
    <tr><td align="center" style="padding:28px 12px 40px;">
      <table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" style="width:620px;max-width:100%;background:#17171c;border:1px solid #303038;border-radius:18px;overflow:hidden;">
        <tr><td style="padding:22px 28px;text-align:center;background:#0f0f13;border-bottom:1px solid #35353e;">
          <img src="${logo}" alt="MD Recargas" width="150" style="display:inline-block;width:150px;max-width:70%;height:auto;" />
        </td></tr>
        <tr><td style="padding:36px 32px 38px;">
          <p style="margin:0 0 11px;font-size:11px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;color:#f5b721;">Conta criada com sucesso</p>
          <h1 style="margin:0 0 18px;font-size:29px;line-height:36px;color:#fbfaf6;">Bem-vindo à MD Recargas, ${recipient}.</h1>
          <p style="margin:0 0 14px;font-size:15px;line-height:24px;color:#d9d7df;">A sua conta está pronta. Agora pode encontrar recargas, gift cards e produtos digitais num só lugar.</p>
          <p style="margin:0 0 27px;font-size:14px;line-height:22px;color:#aaa9b1;">Escolha o que precisa e acompanhe os seus pedidos diretamente na sua conta. Se precisar de ajuda, a nossa equipa está disponível para apoiar.</p>
          <a href="${productsUrl}" style="display:inline-block;padding:14px 21px;border-radius:7px;background:#f5b721;color:#171717;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;">Explorar produtos</a>
          <p style="margin:24px 0 0;font-size:13px;line-height:20px;color:#aaa9b1;">Também pode <a href="${accountUrl}" style="color:#f5b721;text-decoration:underline;">aceder à sua conta</a> a qualquer momento.</p>
        </td></tr>
        <tr><td style="padding:19px 24px;border-top:1px solid #303038;text-align:center;font-size:11px;line-height:18px;color:#8f8f98;">MD Recargas · recargas@morasio.online · WhatsApp +244 973 929 712</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function generateEmailText(data: EmailTemplateData): string {
  const state = STATUS[data.status] || STATUS.pending;
  const trackingUrl = data.trackingUrl?.trim() || `${SITE_URL}/pedido/${encodeURIComponent(data.orderNumber)}`;
  const items = data.items || [];
  const itemsText = items.length
    ? items
        .map((item) => {
          const game = item.gameName && item.gameName !== itemName(item) ? ` | ${item.gameName}` : "";
          const accountDetails = [
            item.playerId ? `ID: ${item.playerId}` : "",
            item.playerNickname ? `Nickname: ${item.playerNickname}` : "",
          ].filter(Boolean).join(" | ");
          const account = accountDetails ? ` | ${accountDetails}` : "";
          return `- ${item.quantity}x ${itemName(item)}${game}${account} — ${formatPrice(itemPrice(item))}`;
        })
        .join("\n")
    : "- Consulte os detalhes no site.";

  return [
    "MD RECARGAS",
    `${state.label} — PEDIDO #${data.orderNumber}`,
    "",
    `Olá, ${data.customerName}!`,
    data.customIntro || state.description,
    data.customMessage || "",
    `Método de pagamento: ${humanizePaymentMethod(data.paymentMethod)}`,
    data.customerPhone ? `Telefone usado na compra: ${data.customerPhone}` : "",
    data.paymentReference ? `Referência de pagamento: ${data.paymentReference}` : "",
    "",
    "ITENS DO PEDIDO",
    itemsText,
    "",
    `TOTAL: ${formatPrice(data.totalAmount)}`,
    "",
    `Acompanhe o pedido: ${trackingUrl}`,
    "Suporte: recargas@morasio.online | WhatsApp: +244 973 929 712",
  ]
    .filter(Boolean)
    .join("\n");
}

export function generateEmailHTML(data: EmailTemplateData): string {
  const state = STATUS[data.status] || STATUS.pending;
  const items = data.items || [];
  const customerName = escapeHtml(data.customerName || "Cliente");
  const orderNumber = escapeHtml(data.orderNumber);
  const paymentMethod = escapeHtml(humanizePaymentMethod(data.paymentMethod));
  const trackingUrl = data.trackingUrl?.trim() || `${SITE_URL}/pedido/${encodeURIComponent(data.orderNumber)}`;
  const safeTrackingUrl = escapeHtml(trackingUrl);
  const customIntro = data.customIntro?.trim() ? `<p style="margin:0 0 14px;font-family:Arial,sans-serif;font-size:14px;line-height:21px;color:#d9d7df;">${escapeHtml(data.customIntro)}</p>` : "";
  const customMessage = data.customMessage?.trim() ? `<p style="margin:0 0 25px;font-family:Arial,sans-serif;font-size:13px;line-height:20px;color:#aaa9b1;">${escapeHtml(data.customMessage)}</p>` : "";
  const customCtaLabel = escapeHtml(data.customCtaLabel?.trim() || "ACOMPANHAR O MEU PEDIDO");

  const itemsHtml = items.length
    ? items
        .map((item) => {
          const name = escapeHtml(itemName(item));
          const game = item.gameName && item.gameName !== itemName(item) ? escapeHtml(item.gameName) : "";
          const imageUrl = escapeHtml(safeImageUrl(item.productImage || item.imageUrl));
          const accountDetails = [
            item.playerId ? `ID: ${item.playerId}` : "",
            item.playerNickname ? `Nickname: ${item.playerNickname}` : "",
          ].filter(Boolean).join(" | ");
          const player = accountDetails
            ? `<div style="margin-top:4px;font-family:Arial,sans-serif;font-size:11px;line-height:16px;color:#8f8f98;">Conta: ${escapeHtml(accountDetails)}</div>`
            : "";

          return `
            <tr>
              <td style="padding:0 0 12px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #33333a;border-radius:12px;background:#1b1b20;">
                  <tr>
                    <td width="92" style="padding:12px;vertical-align:middle;">
                      <img class="order-item-image" src="${imageUrl}" alt="${name}" width="68" height="68" style="display:block;width:68px;height:68px;border-radius:10px;object-fit:cover;background:#101014;border:1px solid #3a3a43;" />
                    </td>
                    <td style="padding:12px 8px 12px 0;vertical-align:middle;">
                      <div style="font-family:Arial,sans-serif;font-size:14px;line-height:19px;font-weight:700;color:#fbfaf6;">${name}</div>
                      ${game ? `<div style="margin-top:3px;font-family:Arial,sans-serif;font-size:11px;line-height:16px;color:#f5b721;text-transform:uppercase;letter-spacing:.7px;">${game}</div>` : ""}
                      ${player}
                    </td>
                    <td width="104" style="padding:12px 14px 12px 6px;vertical-align:middle;text-align:right;">
                      <div style="font-family:Arial,sans-serif;font-size:11px;line-height:16px;color:#8f8f98;">${Math.max(1, Number(item.quantity || 1))} unidade${Number(item.quantity || 1) > 1 ? "s" : ""}</div>
                      <div style="margin-top:4px;font-family:Arial,sans-serif;font-size:14px;line-height:18px;font-weight:800;color:#f5b721;white-space:nowrap;">${escapeHtml(formatPrice(itemPrice(item)))}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
        })
        .join("")
    : `<tr><td style="padding:20px;border:1px solid #33333a;border-radius:12px;background:#1b1b20;font-family:Arial,sans-serif;font-size:14px;color:#b4b3ba;">Os itens do pedido estarão disponíveis na página de acompanhamento.</td></tr>`;

  const paymentReferenceHtml = data.paymentReference
    ? `
      <tr>
        <td style="padding:0 0 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#111116;border:1px dashed #f5b721;border-radius:12px;">
            <tr><td style="padding:16px 18px 4px;text-align:center;font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.2px;color:#c3a560;">REFERÊNCIA DE PAGAMENTO</td></tr>
            <tr><td style="padding:2px 18px 16px;text-align:center;font-family:Arial,sans-serif;font-size:27px;font-weight:800;letter-spacing:4px;color:#f5b721;">${escapeHtml(data.paymentReference)}</td></tr>
          </table>
        </td>
      </tr>`
    : "";

  const deliveryHtml = data.deliveryAddress
    ? `
      <tr>
        <td style="padding:0 0 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#18181d;border-left:3px solid #f5b721;">
            <tr><td style="padding:13px 15px;font-family:Arial,sans-serif;font-size:12px;line-height:18px;color:#c9c8cf;"><strong style="color:#fbfaf6;">Entrega:</strong> ${escapeHtml(data.deliveryAddress)}</td></tr>
          </table>
        </td>
      </tr>`
    : "";

  return `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(generateEmailSubject(data.status, data.orderNumber, data.customSubject))}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-shell { width: 100% !important; }
      .mobile-pad { padding-left: 20px !important; padding-right: 20px !important; }
      .hero-copy { padding: 28px 20px !important; }
      .hero-title { font-size: 29px !important; line-height: 32px !important; }
      .footer-link { display: block !important; margin: 8px 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#0d0d10;">
  <span style="display:none!important;font-size:1px;line-height:1px;color:#0d0d10;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(state.label)} — pedido #${orderNumber}. ${escapeHtml(state.description)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0;padding:0;background:#0d0d10;">
    <tr>
      <td align="center" style="padding:28px 12px 40px;">
        <table role="presentation" class="email-shell" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;background:#17171c;border:1px solid #303038;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="padding:0;background:#0f0f13;border-bottom:1px solid #35353e;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding:20px 28px;vertical-align:middle;">
                    <img src="${BRAND_LOGO_URL}" alt="MD Recargas" width="138" style="display:block;width:138px;max-width:138px;height:auto;" />
                  </td>
                  <td align="right" style="padding:20px 28px;vertical-align:middle;font-family:Arial,sans-serif;font-size:10px;letter-spacing:1.1px;color:#a2a1aa;">RECARGAS &nbsp;•&nbsp; GIFT CARDS</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#211b31 url('${HERO_IMAGE_URL}') center/cover no-repeat;">
              <div class="hero-copy" style="padding:42px 40px;background:linear-gradient(90deg,rgba(14,14,18,.95) 0%,rgba(20,15,31,.84) 56%,rgba(23,14,34,.42) 100%);">
                <div style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;color:${state.accent};">MD RECARGAS // CENTRO DE PEDIDOS</div>
                <div class="hero-title" style="margin-top:10px;font-family:Arial,sans-serif;font-size:34px;line-height:38px;font-weight:800;letter-spacing:-.8px;color:#ffffff;">${escapeHtml(state.label)}</div>
                <div style="width:54px;height:3px;margin-top:18px;background:${state.accent};"></div>
                <p style="max-width:455px;margin:16px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:21px;color:#e1dfe7;">${escapeHtml(state.description)}</p>
              </div>
            </td>
          </tr>
          <tr>
            <td class="mobile-pad" style="padding:34px 40px 12px;">
              <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:18px;line-height:25px;font-weight:700;color:#fbfaf6;">Olá, ${customerName}!</p>
              <p style="margin:0 0 14px;font-family:Arial,sans-serif;font-size:13px;line-height:20px;color:#aaa9b1;">Pedido <strong style="color:#f5b721;">#${orderNumber}</strong> atualizado. Os seus produtos e o valor estão detalhados abaixo.</p>
              ${customIntro}${customMessage}

              <table class="order-meta" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px;">
                <tr>
                  <td style="padding:15px 16px;background:#202027;border:1px solid #34343c;border-radius:10px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="font-family:Arial,sans-serif;font-size:11px;line-height:17px;color:#8f8f98;text-transform:uppercase;letter-spacing:.8px;">Método de pagamento</td>
                        <td align="right" style="font-family:Arial,sans-serif;font-size:13px;line-height:17px;font-weight:700;color:#fbfaf6;">${paymentMethod}</td>
                      </tr>
                      ${data.customerPhone ? `<tr><td colspan="2" style="padding-top:8px;font-family:Arial,sans-serif;font-size:11px;line-height:17px;color:#8f8f98;">Telefone usado na compra: <strong style="color:#fbfaf6;">${escapeHtml(data.customerPhone)}</strong></td></tr>` : ""}
                    </table>
                  </td>
                </tr>
              </table>

              ${paymentReferenceHtml}
              ${deliveryHtml}

              <div style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.2px;color:#c3a560;">SEUS PRODUTOS</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemsHtml}</table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:1px solid #36363f;">
                <tr>
                  <td style="padding:20px 0 26px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#dedde3;">TOTAL DO PEDIDO</td>
                  <td align="right" style="padding:20px 0 26px;font-family:Arial,sans-serif;font-size:22px;font-weight:800;color:#f5b721;">${escapeHtml(formatPrice(data.totalAmount))}</td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 30px;">
                <tr>
                  <td align="center" style="border-radius:9px;background:#f5b721;">
                    <a href="${safeTrackingUrl}" style="display:block;padding:17px 22px;font-family:Arial,sans-serif;font-size:14px;font-weight:800;letter-spacing:.7px;color:#171717;text-decoration:none;">${customCtaLabel}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="mobile-pad" style="padding:22px 40px;background:#111116;border-top:1px solid #303038;text-align:center;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:19px;color:#aaa9b1;">Precisa de ajuda? Responda a este e-mail ou fale com a nossa equipa.</p>
              <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:#f5b721;"><a href="mailto:recargas@morasio.online" style="color:#f5b721;text-decoration:none;">recargas@morasio.online</a> &nbsp;|&nbsp; <a href="https://wa.me/244973929712" style="color:#f5b721;text-decoration:none;">WhatsApp</a></p>
              <p style="margin:18px 0 0;font-family:Arial,sans-serif;font-size:10px;line-height:16px;color:#6f6e77;">MD Recargas · Angola · Mensagem automática sobre o pedido #${orderNumber}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}


export interface InvoiceTemplateData extends EmailTemplateData {
  issuedAt?: string | Date | null;
  company?: {
    name?: string;
    nif?: string;
    email?: string;
    phone?: string;
    address?: string;
    logo?: string | null;
  };
}

function formatIssueDate(value?: string | Date | null): string {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime())
    ? new Date().toLocaleDateString("pt-AO")
    : date.toLocaleDateString("pt-AO", { day: "2-digit", month: "long", year: "numeric" });
}

/**
 * Fatura comercial visualmente independente do e-mail de estado do pedido.
 * Não cria um documento fiscal; apresenta um resumo comercial do pedido para o cliente.
 */
export function generateInvoiceEmailHTML(data: InvoiceTemplateData): string {
  const company = {
    name: data.company?.name || "MD Recargas",
    nif: data.company?.nif || "5002678500",
    email: data.company?.email || "recargas@morasio.online",
    phone: data.company?.phone || "+244 973 929 712",
    address: data.company?.address || "Luanda, Angola",
  };
  const companyLogo = safeImageUrl(data.company?.logo || BRAND_LOGO_URL);
  const state = STATUS[data.status] || STATUS.pending;
  const items = data.items || [];
  const issueDate = formatIssueDate(data.issuedAt);
  const orderNumber = escapeHtml(data.orderNumber);
  const customerName = escapeHtml(data.customerName || "Cliente");
  const trackingUrl = data.trackingUrl?.trim() || `${SITE_URL}/pedido/${encodeURIComponent(data.orderNumber)}`;
  const safeTrackingUrl = escapeHtml(trackingUrl);

  const lineItems = items.length
    ? items.map((item) => {
        const imageUrl = escapeHtml(safeImageUrl(item.productImage || item.imageUrl));
        const name = escapeHtml(itemName(item));
        const subtitle = item.gameName && item.gameName !== itemName(item)
          ? escapeHtml(item.gameName)
          : "Produto MD Recargas";
        const accountDetails = [
          item.playerId ? `ID: ${item.playerId}` : "",
          item.playerNickname ? `Nickname: ${item.playerNickname}` : "",
        ].filter(Boolean).join(" | ");
        const account = accountDetails
          ? `<div style="margin-top:3px;font-size:10px;line-height:15px;color:#6c675f;">${escapeHtml(accountDetails)}</div>`
          : "";
        const quantity = Math.max(1, Number(item.quantity || 1));
        const total = formatPrice(itemPrice(item) * quantity);
        return `
          <tr>
            <td style="padding:14px 0;border-bottom:1px solid #e6e2d9;vertical-align:middle;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="60" style="padding-right:12px;vertical-align:middle;"><img src="${imageUrl}" alt="${name}" width="52" height="52" style="display:block;width:52px;height:52px;object-fit:cover;border-radius:8px;border:1px solid #ddd7ca;background:#f4f1e8;" /></td>
                  <td style="vertical-align:middle;font-family:Arial,sans-serif;"><div style="font-size:13px;line-height:18px;font-weight:700;color:#202022;">${name}</div><div style="margin-top:2px;font-size:10px;line-height:15px;letter-spacing:.5px;color:#7c786f;text-transform:uppercase;">${subtitle}</div>${account}</td>
                </tr>
              </table>
            </td>
            <td align="center" style="padding:14px 6px;border-bottom:1px solid #e6e2d9;font-family:Arial,sans-serif;font-size:12px;color:#4d4a45;vertical-align:middle;">${quantity}</td>
            <td align="right" style="padding:14px 0;border-bottom:1px solid #e6e2d9;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#202022;vertical-align:middle;white-space:nowrap;">${escapeHtml(total)}</td>
          </tr>`;
      }).join("")
    : `<tr><td colspan="3" style="padding:16px 0;border-bottom:1px solid #e6e2d9;font-family:Arial,sans-serif;font-size:13px;color:#65615a;">Itens disponíveis na página de acompanhamento do pedido.</td></tr>`;

  const reference = data.paymentReference
    ? `<tr><td style="padding:7px 0;font-family:Arial,sans-serif;font-size:12px;color:#726d64;">Referência de pagamento</td><td align="right" style="padding:7px 0;font-family:Arial,sans-serif;font-size:13px;font-weight:800;letter-spacing:2px;color:#a76e00;">${escapeHtml(data.paymentReference)}</td></tr>`
    : "";

  return `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Fatura de compra #${orderNumber} | MD Recargas</title>
  <style>@media only screen and (max-width:620px){.invoice-shell{width:100%!important}.invoice-pad{padding-left:20px!important;padding-right:20px!important}.invoice-title{font-size:26px!important}.invoice-col{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important}.invoice-total{width:100%!important}.hide-mobile{display:none!important}}</style>
</head>
<body style="margin:0;padding:0;background:#ebe8e0;">
  <span style="display:none!important;font-size:1px;line-height:1px;color:#ebe8e0;max-height:0;max-width:0;opacity:0;overflow:hidden;">Fatura do pedido #${orderNumber} da MD Recargas.</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:#ebe8e0;">
    <tr><td align="center" style="padding:28px 12px 40px;">
      <table role="presentation" class="invoice-shell" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;background:#fbfaf6;border:1px solid #d9d4c9;border-radius:14px;overflow:hidden;">
        <tr><td style="height:6px;background:#f5b721;"></td></tr>
        <tr><td class="invoice-pad" style="padding:28px 40px 24px;background:#171717;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="vertical-align:top;"><img src="${escapeHtml(companyLogo)}" alt="${escapeHtml(company.name)}" width="132" style="display:block;width:132px;height:auto;" /><div style="margin-top:15px;font-family:Arial,sans-serif;font-size:10px;line-height:15px;letter-spacing:1.1px;color:#d9bd75;">FATURA DE COMPRA</div></td>
            <td align="right" style="vertical-align:top;font-family:Arial,sans-serif;"><div class="invoice-title" style="font-size:30px;line-height:34px;font-weight:800;color:#fbfaf6;">#${orderNumber}</div><div style="margin-top:8px;font-size:11px;line-height:16px;color:#bbb8b0;">Emitida em ${escapeHtml(issueDate)}</div><div style="display:inline-block;margin-top:12px;padding:6px 10px;background:${state.accent};border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.8px;color:#171717;">${escapeHtml(state.label)}</div></td>
          </tr></table>
        </td></tr>
        <tr><td class="invoice-pad" style="padding:30px 40px 10px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td class="invoice-col" width="50%" style="padding:0 12px 20px 0;vertical-align:top;font-family:Arial,sans-serif;"><div style="font-size:10px;font-weight:800;letter-spacing:1px;color:#a76e00;text-transform:uppercase;">Faturado a</div><div style="margin-top:7px;font-size:14px;font-weight:700;color:#24221e;">${customerName}</div>${data.customerEmail ? `<div style="margin-top:3px;font-size:12px;color:#6e6a62;">${escapeHtml(data.customerEmail)}</div>` : ""}${data.customerPhone ? `<div style="margin-top:3px;font-size:12px;color:#6e6a62;">${escapeHtml(data.customerPhone)}</div>` : ""}</td>
            <td class="invoice-col" width="50%" style="padding:0 0 20px 12px;vertical-align:top;font-family:Arial,sans-serif;"><div style="font-size:10px;font-weight:800;letter-spacing:1px;color:#a76e00;text-transform:uppercase;">Emitido por</div><div style="margin-top:7px;font-size:14px;font-weight:700;color:#24221e;">${escapeHtml(company.name)}</div><div style="margin-top:3px;font-size:12px;line-height:18px;color:#6e6a62;">NIF ${escapeHtml(company.nif)}<br/>${escapeHtml(company.address)}<br/>${escapeHtml(company.email)}</div></td>
          </tr></table>
          <div style="height:1px;background:#e2ded5;"></div>
        </td></tr>
        <tr><td class="invoice-pad" style="padding:20px 40px 14px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="padding:0 0 10px;font-family:Arial,sans-serif;font-size:10px;font-weight:800;letter-spacing:1px;color:#8a8379;text-transform:uppercase;">Descrição</td><td align="center" width="56" style="padding:0 6px 10px;font-family:Arial,sans-serif;font-size:10px;font-weight:800;letter-spacing:1px;color:#8a8379;text-transform:uppercase;">Qtd.</td><td align="right" width="114" style="padding:0 0 10px;font-family:Arial,sans-serif;font-size:10px;font-weight:800;letter-spacing:1px;color:#8a8379;text-transform:uppercase;">Total</td>
          </tr>${lineItems}</table>
        </td></tr>
        <tr><td class="invoice-pad" style="padding:8px 40px 30px;">
          <table class="invoice-total" role="presentation" align="right" width="310" cellpadding="0" cellspacing="0" border="0"><tr><td>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:15px 18px;background:#f3efe5;border:1px solid #e2dccd;border-radius:10px;">
              <tr><td style="padding:7px 0;font-family:Arial,sans-serif;font-size:12px;color:#726d64;">Método de pagamento</td><td align="right" style="padding:7px 0;font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:#302d29;">${escapeHtml(humanizePaymentMethod(data.paymentMethod))}</td></tr>
              ${reference}
              <tr><td colspan="2" style="padding-top:13px;border-top:1px solid #dcd5c5;"></td></tr>
              <tr><td style="font-family:Arial,sans-serif;font-size:13px;font-weight:800;color:#24221e;">TOTAL PAGO / A PAGAR</td><td align="right" style="font-family:Arial,sans-serif;font-size:20px;font-weight:900;color:#a76e00;">${escapeHtml(formatPrice(data.totalAmount))}</td></tr>
            </table>
          </td></tr></table>
        </td></tr>
        <tr><td class="invoice-pad" style="padding:0 40px 32px;text-align:center;">
          <a href="${safeTrackingUrl}" style="display:inline-block;padding:14px 20px;background:#171717;border-radius:8px;font-family:Arial,sans-serif;font-size:12px;font-weight:800;letter-spacing:.6px;color:#f5b721;text-decoration:none;">CONSULTAR PEDIDO ONLINE</a>
          <p style="margin:20px 0 0;font-family:Arial,sans-serif;font-size:10px;line-height:16px;color:#847e75;">Este é um resumo comercial do seu pedido. Para apoio, responda a este e-mail ou contacte ${escapeHtml(company.phone)}.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}


export interface AffiliateEmailTemplateData {
  recipientName: string;
  affiliateCode?: string | null;
  orderNumber?: string | null;
  orderStatus?: string | null;
  productSummary?: string | null;
  orderTotal?: number | null;
  commissionAmount?: number | null;
  trackingUrl?: string | null;
  affiliateUrl?: string | null;
  heroImageUrl?: string | null;
  kind: "sale" | "completed" | "welcome" | "recovery";
  copy?: {
    subject?: string | null;
    intro?: string | null;
    message?: string | null;
    ctaLabel?: string | null;
  };
}

const AFFILIATE_COPY: Record<AffiliateEmailTemplateData["kind"], { subject: string; intro: string; message: string; ctaLabel: string }> = {
  sale: { subject: "Nova venda atribuída ao seu código", intro: "Uma nova venda foi associada ao seu código de afiliado MD.", message: "A comissão será validada quando o pedido for concluído conforme as regras do programa.", ctaLabel: "Ver área de afiliado" },
  completed: { subject: "Venda concluída: comissão validada", intro: "Uma venda atribuída ao seu código foi concluída com sucesso.", message: "A comissão correspondente foi validada no seu saldo de afiliado.", ctaLabel: "Consultar comissões" },
  welcome: { subject: "Bem-vindo ao programa de afiliados MD", intro: "Agora você pode recomendar a MD Recargas e acompanhar os resultados no seu painel.", message: "Use o seu código com responsabilidade e consulte as regras do programa antes de divulgar.", ctaLabel: "Abrir área de afiliado" },
  recovery: { subject: "Recupere uma venda com a MD Recargas", intro: "Uma pessoa iniciou uma compra usando o seu código, mas ainda não concluiu o pedido.", message: "Compartilhe o seu link novamente ou acompanhe a atividade no seu painel.", ctaLabel: "Voltar ao painel" },
};

function affiliateCopy(data: AffiliateEmailTemplateData) {
  const fallback = AFFILIATE_COPY[data.kind];
  return {
    subject: (data.copy?.subject || fallback.subject).trim().slice(0, 80),
    intro: (data.copy?.intro || fallback.intro).trim().slice(0, 220),
    message: (data.copy?.message || fallback.message).trim().slice(0, 360),
    ctaLabel: (data.copy?.ctaLabel || fallback.ctaLabel).trim().slice(0, 32),
  };
}

export function generateAffiliateEmailSubject(data: AffiliateEmailTemplateData): string {
  return `${affiliateCopy(data).subject} | MD Recargas`;
}

export function generateAffiliateEmailText(data: AffiliateEmailTemplateData): string {
  const copy = affiliateCopy(data);
  const lines = [
    "MD RECARGAS — PROGRAMA DE AFILIADOS",
    `Olá, ${data.recipientName || "Afiliado MD"}!`,
    copy.intro,
    copy.message,
    data.affiliateCode ? `Código de afiliado: ${data.affiliateCode}` : "",
    data.orderNumber ? `Pedido: #${data.orderNumber}` : "",
    data.productSummary ? `Produto: ${data.productSummary}` : "",
    typeof data.orderTotal === "number" ? `Valor do pedido: ${formatPrice(data.orderTotal)}` : "",
    typeof data.commissionAmount === "number" ? `Comissão: ${formatPrice(data.commissionAmount)}` : "",
    data.trackingUrl ? `Acompanhar: ${data.trackingUrl}` : "",
    data.affiliateUrl ? `Área de afiliado: ${data.affiliateUrl}` : "",
    "Suporte: recargas@morasio.online | WhatsApp: +244 973 929 712",
  ];
  return lines.filter(Boolean).join("\n\n");
}

export function generateAffiliateEmailHTML(data: AffiliateEmailTemplateData): string {
  const copy = affiliateCopy(data);
  const recipientName = escapeHtml(data.recipientName || "Afiliado MD");
  const code = data.affiliateCode ? `<span style="display:inline-block;padding:9px 12px;background:#171717;border:1px dashed #f5b721;border-radius:8px;font:800 18px/22px Arial,sans-serif;letter-spacing:2px;color:#f5b721;">${escapeHtml(data.affiliateCode)}</span>` : "";
  const details = [
    data.orderNumber ? `<tr><td style="padding:8px 0;font:12px/18px Arial,sans-serif;color:#8f8f98;">Pedido</td><td align="right" style="padding:8px 0;font:700 13px/18px Arial,sans-serif;color:#fbfaf6;">#${escapeHtml(data.orderNumber)}</td></tr>` : "",
    data.productSummary ? `<tr><td style="padding:8px 0;font:12px/18px Arial,sans-serif;color:#8f8f98;">Produto</td><td align="right" style="padding:8px 0;font:700 13px/18px Arial,sans-serif;color:#fbfaf6;">${escapeHtml(data.productSummary)}</td></tr>` : "",
    typeof data.orderTotal === "number" ? `<tr><td style="padding:8px 0;font:12px/18px Arial,sans-serif;color:#8f8f98;">Valor da venda</td><td align="right" style="padding:8px 0;font:700 13px/18px Arial,sans-serif;color:#fbfaf6;">${escapeHtml(formatPrice(data.orderTotal))}</td></tr>` : "",
    typeof data.commissionAmount === "number" ? `<tr><td style="padding:8px 0;border-top:1px solid #34343c;font:700 12px/18px Arial,sans-serif;color:#f5b721;">Comissão</td><td align="right" style="padding:8px 0;border-top:1px solid #34343c;font:800 18px/22px Arial,sans-serif;color:#f5b721;">${escapeHtml(formatPrice(data.commissionAmount))}</td></tr>` : "",
  ].filter(Boolean).join("");
  const ctaUrl = data.trackingUrl || data.affiliateUrl || `${SITE_URL}/afiliados`;
  const heroImageUrl = escapeHtml(safeImageUrl(data.heroImageUrl || "/images/md-cta-games.jpg"));

  return `<!doctype html><html lang="pt-AO"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${escapeHtml(generateAffiliateEmailSubject(data))}</title><style>@media only screen and (max-width:620px){.email-shell{width:100%!important}.mobile-pad{padding-left:22px!important;padding-right:22px!important}.hero-title{font-size:28px!important;line-height:33px!important}.affiliate-detail td{display:block!important;width:100%!important;text-align:left!important}.affiliate-detail td:last-child{text-align:left!important}}</style></head><body style="margin:0;padding:0;background:#0d0d10;"><span style="display:none!important;font-size:1px;line-height:1px;color:#0d0d10;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(copy.intro)}</span><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0d0d10;"><tr><td align="center" style="padding:26px 12px 38px;"><table role="presentation" class="email-shell" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px;background:#17171c;border:1px solid #303038;border-radius:18px;overflow:hidden;"><tr><td style="height:6px;background:#f5b721;"></td></tr><tr><td style="background:#17171c url('${heroImageUrl}') center/cover no-repeat;"><div class="mobile-pad" style="padding:26px 40px;background:linear-gradient(90deg,rgba(17,17,22,.98),rgba(17,17,22,.78),rgba(17,17,22,.38));"><img src="${BRAND_LOGO_URL}" alt="MD Recargas" width="138" style="display:block;width:138px;height:auto;"/><div style="margin-top:18px;font:700 10px/15px Arial,sans-serif;letter-spacing:1.4px;color:#f5b721;">PROGRAMA DE AFILIADOS MD</div><div class="hero-title" style="margin-top:8px;font:800 34px/38px Arial,sans-serif;color:#fbfaf6;">${escapeHtml(copy.subject)}</div></div></td></tr><tr><td class="mobile-pad" style="padding:32px 40px 36px;"><p style="margin:0 0 10px;font:700 18px/25px Arial,sans-serif;color:#fbfaf6;">Olá, ${recipientName}!</p><p style="margin:0 0 12px;font:14px/21px Arial,sans-serif;color:#d9d7df;">${escapeHtml(copy.intro)}</p><p style="margin:0 0 22px;font:13px/20px Arial,sans-serif;color:#aaa9b1;">${escapeHtml(copy.message)}</p>${code ? `<div style="margin:0 0 22px;text-align:center;">${code}</div>` : ""}${details ? `<table class="affiliate-detail" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 26px;padding:10px 15px;background:#202027;border:1px solid #34343c;border-radius:10px;">${details}</table>` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border-radius:9px;background:#f5b721;"><a href="${escapeHtml(ctaUrl)}" style="display:block;padding:16px 20px;font:800 13px/18px Arial,sans-serif;letter-spacing:.5px;color:#171717;text-decoration:none;">${escapeHtml(copy.ctaLabel)}</a></td></tr></table></td></tr><tr><td class="mobile-pad" style="padding:22px 40px;background:#111116;border-top:1px solid #303038;text-align:center;"><p style="margin:0;font:12px/19px Arial,sans-serif;color:#aaa9b1;">Precisa de ajuda? Responda a este e-mail ou fale com a equipa.</p><p style="margin:8px 0 0;font:700 12px/19px Arial,sans-serif;color:#f5b721;"><a href="mailto:recargas@morasio.online" style="color:#f5b721;text-decoration:none;">recargas@morasio.online</a> | <a href="https://wa.me/244973929712" style="color:#f5b721;text-decoration:none;">WhatsApp</a></p></td></tr></table></td></tr></table></body></html>`;
}


export interface MarketingCampaignEmailData {
  recipientName?: string | null;
  subject: string;
  preheader?: string | null;
  body: string;
  ctaLabel: string;
  ctaUrl?: string | null;
  heroImageUrl?: string | null;
  secondaryImageUrl?: string | null;
}

export interface EmailTemplatePreset {
  id: string;
  name: string;
  audience: "marketing" | "affiliate";
  subject: string;
  preheader: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  heroImageUrl: string;
  secondaryImageUrl: string;
}

export const EMAIL_TEMPLATE_PRESETS: EmailTemplatePreset[] = [
  { id: "marketing-new-products", name: "Novos produtos gamer", audience: "marketing", subject: "Novidades gamer na MD Recargas", preheader: "Descubra novas opções para a sua próxima partida.", body: "Chegaram novas opções ao catálogo da MD Recargas. Escolha o seu jogo, confirme os detalhes e prepare a próxima partida com uma experiência simples e segura.", ctaLabel: "Explorar novidades", ctaUrl: SITE_URL + "/produtos", heroImageUrl: "/images/md-hero-recharge.jpg", secondaryImageUrl: "/games/free-fire.jpg" },
  { id: "marketing-catalog", name: "Catálogo completo", audience: "marketing", subject: "A sua próxima recarga está à espera", preheader: "Encontre recargas para os jogos que você mais joga.", body: "Explore o catálogo completo da MD Recargas e encontre opções para Free Fire, PlayStation, Xbox, Roblox e outros jogos digitais.", ctaLabel: "Ver catálogo", ctaUrl: SITE_URL + "/produtos", heroImageUrl: "/images/md-cta-games.jpg", secondaryImageUrl: "/images/md-blog-gaming.jpg" },
  { id: "marketing-fast-delivery", name: "Entrega rápida", audience: "marketing", subject: "Volte ao jogo sem perder tempo", preheader: "Uma experiência de recarga clara, rápida e segura.", body: "Escolha o produto certo, siga as instruções de pagamento e acompanhe o pedido pela área de pedidos da MD Recargas.", ctaLabel: "Começar recarga", ctaUrl: SITE_URL + "/produtos", heroImageUrl: "/images/md-banner-fast-delivery.jpg", secondaryImageUrl: "/images/md-cta-delivery.jpg" },
  { id: "marketing-support", name: "Suporte e confiança", audience: "marketing", subject: "Compra segura, suporte humano", preheader: "Conte com a MD Recargas quando precisar.", body: "Se tiver alguma dúvida sobre produto, pagamento ou acompanhamento, a nossa equipa está disponível para ajudar pelo site e pelo WhatsApp.", ctaLabel: "Falar com suporte", ctaUrl: SITE_URL + "/suporte", heroImageUrl: "/images/md-banner-secure-payment.jpg", secondaryImageUrl: "/images/md-support-screenshot.png" },
  { id: "affiliate-welcome", name: "Boas-vindas ao afiliado", audience: "affiliate", subject: "Comece a crescer com a MD Recargas", preheader: "O seu código de afiliado está pronto para ser divulgado.", body: "Partilhe a MD Recargas com responsabilidade, acompanhe os seus resultados e consulte as regras do programa sempre que precisar.", ctaLabel: "Abrir área de afiliado", ctaUrl: SITE_URL + "/afiliados", heroImageUrl: "/games/black-clover.jpg", secondaryImageUrl: "/images/md-cta-games.jpg" },
  { id: "affiliate-sales", name: "Nova venda atribuída", audience: "affiliate", subject: "Há uma nova venda ligada ao seu código", preheader: "Veja a atualização da atividade do seu código.", body: "Uma nova venda foi associada ao seu código de afiliado. A comissão será validada de acordo com o estado final do pedido e as regras do programa.", ctaLabel: "Consultar atividade", ctaUrl: SITE_URL + "/afiliados", heroImageUrl: "/games/delta-force.png", secondaryImageUrl: "/images/md-banner-fast-delivery.jpg" },
  { id: "affiliate-completed", name: "Venda concluída", audience: "affiliate", subject: "Venda concluída e comissão validada", preheader: "Uma venda do seu código foi concluída.", body: "A venda atribuída ao seu código foi concluída. Consulte o seu painel para acompanhar a comissão e os próximos resultados.", ctaLabel: "Ver comissões", ctaUrl: SITE_URL + "/afiliados", heroImageUrl: "/games/free-fire.jpg", secondaryImageUrl: "/images/md-banner-secure-payment.jpg" },
  { id: "affiliate-growth", name: "Motivação para afiliados", audience: "affiliate", subject: "Leve mais jogadores para a próxima partida", preheader: "Ideias simples para divulgar a MD Recargas.", body: "Escolha os jogos que o seu público mais procura, partilhe o seu código de forma transparente e acompanhe a evolução no painel de afiliado.", ctaLabel: "Abrir painel", ctaUrl: SITE_URL + "/afiliados", heroImageUrl: "/games/black-clover.jpg", secondaryImageUrl: "/games/delta-force.png" },
];

export function generateMarketingCampaignText(data: MarketingCampaignEmailData): string {
  const greeting = data.recipientName ? `Olá, ${data.recipientName}!` : "Olá!";
  return ["MD RECARGAS", data.subject, greeting, data.body, `${data.ctaLabel}: ${data.ctaUrl || SITE_URL}`, "Suporte: recargas@morasio.online | WhatsApp: +244 973 929 712"].join("\n\n");
}

export function generateMarketingCampaignHTML(data: MarketingCampaignEmailData): string {
  const subject = escapeHtml(data.subject.slice(0, 100));
  const preheader = escapeHtml(data.preheader || "");
  const greeting = escapeHtml(data.recipientName ? `Olá, ${data.recipientName}!` : "Olá!");
  const body = escapeHtml(data.body).replace(/\n/g, "<br />");
  const ctaUrl = escapeHtml(data.ctaUrl || SITE_URL);
  const ctaLabel = escapeHtml(data.ctaLabel.slice(0, 48));
  const heroImageUrl = escapeHtml(safeImageUrl(data.heroImageUrl || "/images/md-hero-recharge.jpg"));
  const secondaryImageUrl = escapeHtml(safeImageUrl(data.secondaryImageUrl || "/images/md-cta-games.jpg"));
  return `<!doctype html><html lang="pt-AO"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="x-apple-disable-message-reformatting"/><style>@media only screen and (max-width:620px){.campaign-shell{width:100%!important}.campaign-pad{padding-left:22px!important;padding-right:22px!important}.campaign-title{font-size:27px!important;line-height:33px!important}.campaign-hero{height:145px!important}}</style><title>${subject}</title></head><body style="margin:0;padding:0;background:#0d0d10;"><div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0d0d10;"><tr><td align="center" style="padding:26px 12px 38px;"><table role="presentation" class="campaign-shell" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:100%;background:#17171c;border:1px solid #303038;border-radius:18px;overflow:hidden;"><tr><td style="height:6px;background:#f5b721;"></td></tr><tr><td style="background:#17171c url('${heroImageUrl}') center/cover no-repeat;"><div class="campaign-pad" style="padding:26px 40px;background:linear-gradient(90deg,rgba(17,17,22,.98),rgba(17,17,22,.78),rgba(17,17,22,.35));"><img src="${BRAND_LOGO_URL}" alt="MD Recargas" width="138" style="display:block;width:138px;height:auto;"/><p style="margin:20px 0 8px;font:700 10px/15px Arial,sans-serif;letter-spacing:1.4px;color:#f5b721;">MD RECARGAS</p><h1 class="campaign-title" style="margin:0;font:800 32px/38px Arial,sans-serif;color:#fbfaf6;">${subject}</h1></div></td></tr><tr><td class="campaign-pad" style="padding:32px 40px 36px;"><p style="margin:0 0 14px;font:700 18px/25px Arial,sans-serif;color:#fbfaf6;">${greeting}</p><img class="campaign-hero" src="${secondaryImageUrl}" alt="Imagem gamer MD Recargas" width="560" style="display:block;width:100%;max-width:560px;height:190px;object-fit:cover;border-radius:12px;margin:0 0 22px;border:1px solid #34343c;background:#111116;"/><div style="margin:0 0 26px;font:14px/23px Arial,sans-serif;color:#d9d7df;">${body}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border-radius:9px;background:#f5b721;"><a href="${ctaUrl}" style="display:block;padding:16px 20px;font:800 13px/18px Arial,sans-serif;letter-spacing:.5px;color:#171717;text-decoration:none;">${ctaLabel}</a></td></tr></table></td></tr><tr><td style="padding:22px 40px;background:#111116;border-top:1px solid #303038;text-align:center;"><p style="margin:0;font:12px/19px Arial,sans-serif;color:#aaa9b1;">Precisa de ajuda? recargas@morasio.online | WhatsApp +244 973 929 712</p></td></tr></table></td></tr></table></body></html>`;
}


/**
 * Renderiza HTML produzido pela IA sem permitir scripts, formulários ou URLs javascript/data.
 * O HTML nunca controla preços, destinatários ou links comerciais: esses valores são substituídos pelo servidor.
 */
export function renderGeneratedMarketingCampaignHTML(data: MarketingCampaignEmailData, generatedHtml?: string | null): string {
  const candidate = String(generatedHtml || "").trim();
  if (!candidate) return generateMarketingCampaignHTML(data);

  const sanitized = candidate
    .slice(0, 36000)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?(iframe|object|embed|form|input|button|textarea|select)[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/(href|src)\s*=\s*(?:"|')\s*javascript:[^"']*(?:"|')/gi, '$1="#"')
    .replace(/(href|src)\s*=\s*(?:"|')\s*data:[^"']*(?:"|')/gi, '$1="#"');

  const values: Record<string, string> = {
    recipientName: escapeHtml(data.recipientName || "Cliente"),
    subject: escapeHtml(data.subject.slice(0, 100)),
    preheader: escapeHtml(data.preheader || ""),
    body: escapeHtml(data.body).replace(/\r?\n/g, "<br />"),
    ctaLabel: escapeHtml(data.ctaLabel.slice(0, 48)),
    ctaUrl: escapeHtml(data.ctaUrl || SITE_URL),
    heroImageUrl: escapeHtml(safeImageUrl(data.heroImageUrl || "/images/md-hero-recharge.jpg")),
    secondaryImageUrl: escapeHtml(safeImageUrl(data.secondaryImageUrl || "/images/md-cta-games.jpg")),
    logoUrl: escapeHtml(BRAND_LOGO_URL),
  };

  return sanitized.replace(/\{\{\s*(recipientName|subject|preheader|body|ctaLabel|ctaUrl|heroImageUrl|secondaryImageUrl|logoUrl)\s*\}\}/g, (_token, key: string) => values[key] || "");
}
