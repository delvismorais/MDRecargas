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
  orderNumber: string;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  paymentReference?: string | null;
  deliveryAddress?: string | null;
  deliveryDate?: string | Date | null;
  items?: EmailTemplateItem[];
}

const SITE_URL = "https://recargas.morasio.shop";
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

export function generateEmailSubject(status: string, orderNumber: string): string {
  const label = STATUS[status]?.label || "ATUALIZAÇÃO DO PEDIDO";
  return `${label} — Pedido #${orderNumber} | MD Recargas`;
}

export function generateEmailText(data: EmailTemplateData): string {
  const state = STATUS[data.status] || STATUS.pending;
  const items = data.items || [];
  const itemsText = items.length
    ? items
        .map((item) => `- ${item.quantity}x ${itemName(item)} — ${formatPrice(itemPrice(item))}`)
        .join("\n")
    : "- Consulte os detalhes no site.";

  return [
    "MD RECARGAS",
    `${state.label} — PEDIDO #${data.orderNumber}`,
    "",
    `Olá, ${data.customerName}!`,
    state.description,
    "",
    `Método de pagamento: ${humanizePaymentMethod(data.paymentMethod)}`,
    data.paymentReference ? `Referência de pagamento: ${data.paymentReference}` : "",
    "",
    "ITENS DO PEDIDO",
    itemsText,
    "",
    `TOTAL: ${formatPrice(data.totalAmount)}`,
    "",
    `Acompanhe o pedido: ${SITE_URL}/pedido/${data.orderNumber}`,
    "Suporte: recargas@morasio.shop | WhatsApp: +244 973 929 712",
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
  const trackingUrl = `${SITE_URL}/pedido/${encodeURIComponent(data.orderNumber)}`;

  const itemsHtml = items.length
    ? items
        .map((item) => {
          const name = escapeHtml(itemName(item));
          const game = item.gameName && item.gameName !== itemName(item) ? escapeHtml(item.gameName) : "";
          const imageUrl = escapeHtml(safeImageUrl(item.productImage || item.imageUrl));
          const player = item.playerNickname || item.playerId
            ? `<div style="margin-top:4px;font-family:Arial,sans-serif;font-size:11px;line-height:16px;color:#8f8f98;">Conta: ${escapeHtml(item.playerNickname || item.playerId)}</div>`
            : "";

          return `
            <tr>
              <td style="padding:0 0 12px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #33333a;border-radius:12px;background:#1b1b20;">
                  <tr>
                    <td width="92" style="padding:12px;vertical-align:middle;">
                      <img src="${imageUrl}" alt="${name}" width="68" height="68" style="display:block;width:68px;height:68px;border-radius:10px;object-fit:cover;background:#101014;border:1px solid #3a3a43;" />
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
  <title>${escapeHtml(generateEmailSubject(data.status, data.orderNumber))}</title>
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
  <span style="display:none!important;font-size:1px;line-height:1px;color:#0d0d10;max-height:0;max-width:0;opacity:0;overflow:hidden;">Atualização do pedido #${orderNumber} na MD Recargas.</span>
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
              <p style="margin:0 0 25px;font-family:Arial,sans-serif;font-size:13px;line-height:20px;color:#aaa9b1;">Pedido <strong style="color:#f5b721;">#${orderNumber}</strong> atualizado. Os seus produtos e o valor estão detalhados abaixo.</p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px;">
                <tr>
                  <td style="padding:15px 16px;background:#202027;border:1px solid #34343c;border-radius:10px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="font-family:Arial,sans-serif;font-size:11px;line-height:17px;color:#8f8f98;text-transform:uppercase;letter-spacing:.8px;">Método de pagamento</td>
                        <td align="right" style="font-family:Arial,sans-serif;font-size:13px;line-height:17px;font-weight:700;color:#fbfaf6;">${paymentMethod}</td>
                      </tr>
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
                    <a href="${trackingUrl}" style="display:block;padding:17px 22px;font-family:Arial,sans-serif;font-size:14px;font-weight:800;letter-spacing:.7px;color:#171717;text-decoration:none;">ACOMPANHAR O MEU PEDIDO</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="mobile-pad" style="padding:22px 40px;background:#111116;border-top:1px solid #303038;text-align:center;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:19px;color:#aaa9b1;">Precisa de ajuda? Responda a este e-mail ou fale com a nossa equipa.</p>
              <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:#f5b721;"><a href="mailto:recargas@morasio.shop" style="color:#f5b721;text-decoration:none;">recargas@morasio.shop</a> &nbsp;|&nbsp; <a href="https://wa.me/244973929712" style="color:#f5b721;text-decoration:none;">WhatsApp</a></p>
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
