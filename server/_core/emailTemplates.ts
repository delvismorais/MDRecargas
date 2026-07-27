/**
 * Email Templates para MD Recargas
 * Design Escuro Gamer - Identidade Visual: Azul, Branco, Preto e Amarelo
 * (Compatível com Gmail, Outlook, Apple Mail)
 */

export interface EmailTemplateData {
  customerName: string;
  orderNumber: string;
  status: "pending" | "paid" | "processing" | "completed" | "cancelled" | "refunded";
  totalAmount: number;
  items: Array<{
    productName: string;
    gameName: string;
    quantity: number;
    productPrice: number;
    playerId?: string;
    playerNickname?: string;
    /** Tipo de produto para determinar o rótulo do campo de identificação */
    productSubtype?: "digital_game" | "digital_other" | "physical" | null;
    categoryType?: "digital" | "physical" | null;
  }>;
  paymentMethod?: string;
  customerEmail?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  deliveryDate?: string;
  trackingLink?: string;
  notes?: string;
}

const STORE_NAME = "MD Recargas";
const STORE_LOGO = "https://i.postimg.cc/br7rzzVH/MD-Recargas.png";
const STORE_EMAIL = "morasiodigital@gmail.com";
const STORE_WHATSAPP = "244973929712";

// Paleta de Cores da Marca
const BG_BLACK = "#121212";
const CARD_BLACK = "#1e1e1e";
const TEXT_WHITE = "#ffffff";
const TEXT_MUTED = "#a1a1aa";
const BRAND_BLUE = "#0056b3";
const BRAND_YELLOW = "#facc15";
const SUCCESS_GREEN = "#10b981";
const DANGER_RED = "#ef4444";

const statusConfig: Record<string, { title: string; subtitle: string; alertBox?: string; color: string }> = {
  pending: {
    title: "Pedido Recebido ⏳",
    subtitle: "Recebemos o seu pedido com sucesso. Estamos a aguardar a confirmação do pagamento para iniciar a recarga.",
    alertBox: "PAGAMENTO PENDENTE",
    color: BRAND_YELLOW,
  },
  paid: {
    title: "Pagamento Confirmado ✅",
    subtitle: "Recebemos o seu pagamento! O seu pedido está na fila de processamento.",
    color: SUCCESS_GREEN,
  },
  processing: {
    title: "Em Processamento 🚀",
    subtitle: "O seu pedido está a ser processado. Os seus itens serão entregues em breve.",
    color: BRAND_BLUE,
  },
  completed: {
    title: "Pedido Concluído 🎯",
    subtitle: "O seu pedido foi entregue com sucesso! Obrigado por escolher a MD Recargas.",
    color: SUCCESS_GREEN,
  },
  cancelled: {
    title: "Pedido Cancelado ❌",
    subtitle: "O seu pedido foi cancelado. Se tiver dúvidas, entre em contacto com o suporte.",
    color: DANGER_RED,
  },
  refunded: {
    title: "Reembolso Processado 💰",
    subtitle: "O seu reembolso foi efetuado com sucesso.",
    color: BRAND_YELLOW,
  },
};

function formatPrice(cents: number): string {
  return `${(cents / 100).toFixed(2).replace(".", ",")} Kz`;
}

/**
 * Retorna o rótulo correto para o campo de identificação do item.
 * Mesma lógica do invoiceHelpers.ts no cliente.
 */
function getItemIdLabel(
  productSubtype?: string | null,
  categoryType?: string | null
): string {
  if (categoryType === "physical" || productSubtype === "physical") {
    return "Endereço de Entrega";
  }
  if (productSubtype === "digital_other") {
    return "Email / Conta";
  }
  if (productSubtype === "digital_game") {
    return "ID do Jogador";
  }
  return "Referência";
}

export function generateEmailSubject(status: EmailTemplateData["status"], orderNumber: string): string {
  const statusLabels: Record<string, string> = {
    pending: "Aguardando Pagamento",
    paid: "Pagamento Confirmado",
    processing: "Pedido em Processamento",
    completed: "Pedido Concluído",
    cancelled: "Pedido Cancelado",
    refunded: "Reembolso Processado",
  };
  return `${statusLabels[status]} - Pedido #${orderNumber}`;
}

export function generateEmailHTML(data: EmailTemplateData): string {
  const statusInfo = statusConfig[data.status];
  const trackingLink = data.trackingLink || `https://recargas.morasio.shop/pedido/${data.orderNumber}`;
  const whatsappLink = `https://wa.me/${STORE_WHATSAPP}?text=Olá! Gostaria de enviar o comprovativo do pedido #${data.orderNumber}`;

  // Gera as linhas dos itens para a tabela HTML
  const itemsHTML = data.items.map(item => {
    const idLabel = getItemIdLabel(item.productSubtype, item.categoryType);
    const showNickname = (item.productSubtype === "digital_game" || (!item.productSubtype && item.categoryType === "digital")) && item.playerNickname;

    return `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #333333; color: ${TEXT_WHITE}; font-size: 14px;">
        <span style="color: ${BRAND_YELLOW}; font-weight: bold;">${item.quantity}x</span> ${item.productName}
      </td>
      <td style="padding: 12px 0; border-bottom: 1px solid #333333; text-align: right; color: ${TEXT_MUTED}; font-size: 14px;">
        ${item.gameName}
      </td>
    </tr>
    ${item.playerId ? `
    <tr>
      <td style="padding: 8px 0; color: ${TEXT_MUTED}; font-size: 13px;">${idLabel}:</td>
      <td style="padding: 8px 0; text-align: right; color: ${TEXT_WHITE}; font-weight: bold; font-size: 13px;">${item.playerId}</td>
    </tr>` : ''}
    ${showNickname ? `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #333333; color: ${TEXT_MUTED}; font-size: 13px;">Nickname:</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #333333; text-align: right; color: ${TEXT_WHITE}; font-weight: bold; font-size: 13px;">${item.playerNickname}</td>
    </tr>` : ''}
    <tr>
      <td style="padding: 4px 0; color: ${TEXT_MUTED}; font-size: 12px;">Valor:</td>
      <td style="padding: 4px 0; border-bottom: 1px dashed #444; text-align: right; color: ${BRAND_YELLOW}; font-size: 12px;">${formatPrice(item.productPrice * item.quantity)}</td>
    </tr>
  `;
  }).join('');

  // Barra de progresso do status
  const progressWidth = {
    pending: "25%",
    paid: "50%",
    processing: "75%",
    completed: "100%",
    cancelled: "100%",
    refunded: "100%",
  }[data.status] || "25%";

  return `
<!DOCTYPE html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${generateEmailSubject(data.status, data.orderNumber)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${BG_BLACK}; font-family: 'Segoe UI', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <center style="width: 100%; background-color: ${BG_BLACK};">
    <table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background-color: ${BG_BLACK};">
      
      <!-- CABEÇALHO -->
      <tr>
        <td align="center" style="background-color: ${BRAND_BLUE}; border-bottom: 4px solid ${BRAND_YELLOW}; padding: 40px 20px;">
          <img src="${STORE_LOGO}" alt="${STORE_NAME}" style="max-height: 120px; width: auto; margin-bottom: 20px; display: block;">
          <h1 style="color: ${TEXT_WHITE}; margin: 0; font-size: 24px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">${statusInfo.title}</h1>
        </td>
      </tr>

      <!-- CORPO PRINCIPAL -->
      <tr>
        <td style="padding: 30px 20px;">
          <p style="color: ${TEXT_WHITE}; font-size: 18px; font-weight: bold; margin: 0 0 15px 0;">Olá, ${data.customerName}! 👋</p>
          <p style="color: ${TEXT_MUTED}; font-size: 15px; line-height: 1.6; margin: 0 0 25px 0;">${statusInfo.subtitle}</p>

          ${data.status === 'pending' ? `
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: rgba(250, 204, 21, 0.1); border: 1px solid ${BRAND_YELLOW}; border-left: 4px solid ${BRAND_YELLOW}; border-radius: 6px; margin-bottom: 25px;">
            <tr>
              <td style="padding: 15px;">
                <p style="margin: 0; color: ${TEXT_WHITE}; font-size: 14px;">Status atual: <span style="color: ${BRAND_YELLOW}; font-weight: bold;">${statusInfo.alertBox}</span></p>
                <p style="margin: 5px 0 0 0; color: ${TEXT_MUTED}; font-size: 13px;">Envie o comprovativo pelo WhatsApp para agilizar a confirmação da sua recarga.</p>
              </td>
            </tr>
          </table>` : ''}

          <!-- Número do Pedido -->
          <h2 style="color: ${TEXT_WHITE}; font-size: 20px; margin: 0 0 15px 0;">Pedido Nº <span style="color: ${BRAND_YELLOW};">#${data.orderNumber}</span></h2>
          
          <!-- Barra de Progresso -->
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #333333; height: 6px; border-radius: 3px; margin-bottom: 25px;">
            <tr>
              <td width="${progressWidth}" style="background-color: ${statusInfo.color}; height: 6px; border-radius: 3px;"></td>
              <td></td>
            </tr>
          </table>

          <!-- Resumo da Compra -->
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: ${CARD_BLACK}; border: 1px solid #333333; border-radius: 8px; margin-bottom: 20px;">
            <tr>
              <td style="padding: 20px;">
                <h3 style="color: ${BRAND_YELLOW}; font-size: 16px; margin: 0 0 15px 0; text-transform: uppercase;">📦 Resumo da Compra</h3>
                <table width="100%" border="0" cellpadding="0" cellspacing="0">
                  ${itemsHTML}
                  <tr>
                    <td style="padding: 15px 0 5px 0; color: ${TEXT_MUTED}; font-size: 14px;">Método de Pagamento:</td>
                    <td style="padding: 15px 0 5px 0; text-align: right; color: ${TEXT_WHITE}; font-weight: bold; font-size: 14px;">${data.paymentMethod || 'Express'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0 0 0; color: ${BRAND_YELLOW}; font-size: 18px; font-weight: bold;">Total:</td>
                    <td style="padding: 10px 0 0 0; text-align: right; color: ${BRAND_YELLOW}; font-weight: bold; font-size: 18px;">${formatPrice(data.totalAmount)}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          ${data.deliveryAddress ? `
          <!-- Endereço de Entrega -->
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: ${CARD_BLACK}; border: 1px solid #333333; border-radius: 8px; margin-bottom: 20px;">
            <tr>
              <td style="padding: 15px 20px;">
                <h3 style="color: ${BRAND_YELLOW}; font-size: 14px; margin: 0 0 8px 0; text-transform: uppercase;">📍 Endereço de Entrega</h3>
                <p style="color: ${TEXT_WHITE}; font-size: 14px; margin: 0; line-height: 1.6;">${data.deliveryAddress}</p>
                ${data.deliveryDate ? `<p style="color: ${TEXT_MUTED}; font-size: 13px; margin: 6px 0 0 0;">Data preferida: ${data.deliveryDate}</p>` : ''}
              </td>
            </tr>
          </table>` : ''}

          ${data.notes ? `
          <!-- Observações -->
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: ${CARD_BLACK}; border: 1px solid #444; border-left: 3px solid ${BRAND_BLUE}; border-radius: 6px; margin-bottom: 20px;">
            <tr>
              <td style="padding: 12px 15px;">
                <p style="color: ${TEXT_MUTED}; font-size: 13px; margin: 0 0 4px 0; text-transform: uppercase; font-weight: bold;">Observações</p>
                <p style="color: ${TEXT_WHITE}; font-size: 14px; margin: 0; line-height: 1.5;">${data.notes}</p>
              </td>
            </tr>
          </table>` : ''}

          <!-- Botões de Ação -->
          <table width="100%" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="padding-bottom: 15px;">
                <a href="${trackingLink}" style="background-color: ${BRAND_BLUE}; color: ${TEXT_WHITE}; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: bold; display: inline-block; width: 80%; text-align: center; font-size: 15px; border: 1px solid #004494;">🔗 Acompanhar Pedido</a>
              </td>
            </tr>
            ${data.status === 'pending' ? `
            <tr>
              <td align="center">
                <a href="${whatsappLink}" style="background-color: ${SUCCESS_GREEN}; color: ${TEXT_WHITE}; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: bold; display: inline-block; width: 80%; text-align: center; font-size: 15px; border: 1px solid #059669;">📱 Enviar Comprovativo no WhatsApp</a>
              </td>
            </tr>` : ''}
          </table>

        </td>
      </tr>

      <!-- RODAPÉ -->
      <tr>
        <td align="center" style="padding: 30px 20px; border-top: 1px solid #333333; background-color: ${CARD_BLACK};">
          <img src="${STORE_LOGO}" alt="Logo Footer" style="max-height: 40px; margin-bottom: 15px; opacity: 0.8;">
          <p style="color: ${TEXT_MUTED}; font-size: 13px; margin: 0 0 10px 0; line-height: 1.8;">
            <strong style="color: ${BRAND_YELLOW};">Gamer Que é Gamer Joga Com Vantagem</strong><br>
            📧 <a href="mailto:${STORE_EMAIL}" style="color: ${TEXT_WHITE}; text-decoration: none;">${STORE_EMAIL}</a><br>
            📞 <a href="tel:+244973929712" style="color: ${TEXT_WHITE}; text-decoration: none;">+244 973 929 712</a><br>
            🌐 <a href="https://recargas.morasio.shop" style="color: ${BRAND_BLUE}; text-decoration: none;">recargas.morasio.shop</a>
          </p>
          <p style="color: #666666; font-size: 11px; margin: 20px 0 0 0;">
            Este é um e-mail automático. Por favor, não responda diretamente a esta mensagem.
          </p>
        </td>
      </tr>

    </table>
  </center>
</body>
</html>
  `;
}

// Texto simples como fallback (necessário para filtros de SPAM)
export function generateEmailText(data: EmailTemplateData): string {
  const itemsText = data.items.map(i => {
    const idLabel = getItemIdLabel(i.productSubtype, i.categoryType);
    const idLine = i.playerId ? `\n  ${idLabel}: ${i.playerId}` : '';
    const nickLine = i.playerNickname && (i.productSubtype === 'digital_game' || (!i.productSubtype && i.categoryType === 'digital')) ? `\n  Nickname: ${i.playerNickname}` : '';
    return `${i.quantity}x ${i.productName} (${i.gameName})${idLine}${nickLine}`;
  }).join('\n');

  return `
MD Recargas - ${statusConfig[data.status].title}
Pedido #${data.orderNumber}

Olá ${data.customerName},
${statusConfig[data.status].subtitle}

ITENS:
${itemsText}

Total: ${formatPrice(data.totalAmount)}
Acompanhe seu pedido: ${data.trackingLink || `https://recargas.morasio.shop/pedido/${data.orderNumber}`}
  `;
}
