/**
 * Email Templates para MD Recargas
 * Design Escuro Gamer (Compatível com Gmail, Outlook, Apple Mail)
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
const STORE_LOGO = "https://i.postimg.cc/fWfkGcBh/1000008266-removebg-preview.png";
const STORE_EMAIL = "morasiodigital@gmail.com";
const STORE_WHATSAPP = "244973929712";

// Cores base do tema escuro
const BG_COLOR = "#1a1d24";
const CARD_BG = "#111827";
const TEXT_MAIN = "#ffffff";
const TEXT_MUTED = "#9ca3af";
const PRIMARY_BLUE = "#3b82f6";
const PENDING_RED = "#ef4444";
const SUCCESS_GREEN = "#10b981";

const statusConfig: Record<string, { title: string; subtitle: string; alertBox?: string; color: string }> = {
  pending: {
    title: "Pedido Recebido ✅",
    subtitle: "Recebemos o seu pedido com sucesso. Estamos aguardando a confirmação do pagamento para iniciar a recarga.",
    alertBox: "PAGAMENTO PENDENTE",
    color: PENDING_RED,
  },
  paid: {
    title: "Pagamento Confirmado ✅",
    subtitle: "Recebemos o seu pagamento! O seu pedido está na fila de processamento.",
    color: SUCCESS_GREEN,
  },
  processing: {
    title: "Em Processamento 🚀",
    subtitle: "O seu pedido está a ser processado. Os seus itens serão entregues em breve.",
    color: PRIMARY_BLUE,
  },
  completed: {
    title: "Pedido Concluído 🎯",
    subtitle: "O seu pedido foi entregue com sucesso! Obrigado por escolher a MD Recargas.",
    color: SUCCESS_GREEN,
  },
  cancelled: {
    title: "Pedido Cancelado ❌",
    subtitle: "O seu pedido foi cancelado. Se tiver dúvidas, entre em contacto com o suporte.",
    color: PENDING_RED,
  },
  refunded: {
    title: "Reembolso Processado 💰",
    subtitle: "O seu reembolso foi efetuado com sucesso.",
    color: "#8b5cf6",
  },
};

function formatPrice(cents: number): string {
  return `${(cents / 100).toFixed(2).replace(".", ",")} Kz`;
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

  // Gera as linhas dos itens para a tabela
  const itemsHTML = data.items.map(item => `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; color: ${TEXT_MUTED}; font-size: 14px;">Produto:</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; text-align: right; color: ${TEXT_MAIN}; font-weight: bold; font-size: 14px;">${item.quantity}x ${item.productName}</td>
    </tr>
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; color: ${TEXT_MUTED}; font-size: 14px;">Jogo:</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; text-align: right; color: ${TEXT_MAIN}; font-weight: bold; font-size: 14px;">${item.gameName}</td>
    </tr>
    ${item.playerId ? `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; color: ${TEXT_MUTED}; font-size: 14px;">ID do Jogador:</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; text-align: right; color: ${TEXT_MAIN}; font-weight: bold; font-size: 14px;">${item.playerId}</td>
    </tr>` : ''}
    ${item.playerNickname ? `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; color: ${TEXT_MUTED}; font-size: 14px;">Nickname:</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #374151; text-align: right; color: ${TEXT_MAIN}; font-weight: bold; font-size: 14px;">${item.playerNickname}</td>
    </tr>` : ''}
  `).join('');

  return `
<!DOCTYPE html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${generateEmailSubject(data.status, data.orderNumber)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${BG_COLOR}; font-family: 'Segoe UI', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <center style="width: 100%; background-color: ${BG_COLOR};">
    <table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background-color: ${BG_COLOR};">
      
      <tr>
        <td align="center" style="background: linear-gradient(90deg, #6b21a8 0%, #2563eb 100%); padding: 40px 20px;">
          <img src="${STORE_LOGO}" alt="${STORE_NAME}" style="max-height: 80px; margin-bottom: 20px; display: block;">
          <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: bold;">${statusInfo.title}</h1>
        </td>
      </tr>

      <tr>
        <td style="padding: 30px 20px;">
          <p style="color: ${TEXT_MAIN}; font-size: 16px; font-weight: bold; margin: 0 0 15px 0;">Olá ${data.customerName},</p>
          <p style="color: ${TEXT_MAIN}; font-size: 14px; line-height: 1.6; margin: 0 0 25px 0;">${statusInfo.subtitle}</p>

          ${data.status === 'pending' ? `
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid ${PENDING_RED}; border-radius: 8px; margin-bottom: 25px;">
            <tr>
              <td align="center" style="padding: 15px;">
                <p style="margin: 0; color: ${TEXT_MAIN}; font-size: 14px;">Status atual: <span style="color: ${PENDING_RED}; font-weight: bold;">PAGAMENTO PENDENTE</span></p>
                <p style="margin: 5px 0 0 0; color: ${TEXT_MAIN}; font-size: 13px;">Envie o comprovativo para agilizar a confirmação.</p>
              </td>
            </tr>
          </table>` : ''}

          <h2 style="color: ${PRIMARY_BLUE}; font-size: 20px; margin: 0 0 15px 0;">Pedido Nº ${data.orderNumber}</h2>
          
          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #374151; height: 6px; border-radius: 3px; margin-bottom: 25px;">
            <tr>
              <td width="${data.status === 'pending' ? '25%' : data.status === 'paid' ? '50%' : data.status === 'processing' ? '75%' : '100%'}" style="background-color: ${statusInfo.color}; height: 6px; border-radius: 3px;"></td>
              <td></td>
            </tr>
          </table>

          <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: ${CARD_BG}; border: 1px solid #374151; border-radius: 8px; margin-bottom: 30px;">
            <tr>
              <td style="padding: 20px;">
                <h3 style="color: ${PRIMARY_BLUE}; font-size: 16px; margin: 0 0 15px 0;">📦 Detalhes do Produto</h3>
                <table width="100%" border="0" cellpadding="0" cellspacing="0">
                  ${itemsHTML}
                  <tr>
                    <td style="padding: 15px 0 0 0; color: ${TEXT_MUTED}; font-size: 14px;">Pagamento:</td>
                    <td style="padding: 15px 0 0 0; text-align: right; color: ${TEXT_MAIN}; font-weight: bold; font-size: 14px;">${data.paymentMethod || 'Express'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 15px 0 0 0; color: ${SUCCESS_GREEN}; font-size: 18px; font-weight: bold;">Total:</td>
                    <td style="padding: 15px 0 0 0; text-align: right; color: ${SUCCESS_GREEN}; font-weight: bold; font-size: 18px;">${formatPrice(data.totalAmount)}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <table width="100%" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="padding-bottom: 15px;">
                <a href="${trackingLink}" style="background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: bold; display: inline-block; width: 80%; text-align: center; font-size: 15px;">Acompanhar Pedido</a>
              </td>
            </tr>
            ${data.status === 'pending' ? `
            <tr>
              <td align="center">
                <a href="${whatsappLink}" style="background-color: ${SUCCESS_GREEN}; color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 6px; font-weight: bold; display: inline-block; width: 80%; text-align: center; font-size: 15px;">Enviar Comprovativo no WhatsApp</a>
              </td>
            </tr>` : ''}
          </table>

        </td>
      </tr>

      <tr>
        <td align="center" style="padding: 20px; border-top: 1px solid #374151;">
          <p style="color: ${TEXT_MUTED}; font-size: 12px; margin: 0 0 10px 0;">
            <span style="color: #fbbf24; font-weight: bold;">MD Recargas</span><br><br>
            Gamer Que é Gamer Joga Com Vantagem<br>
            Email: <a href="mailto:${STORE_EMAIL}" style="color: #fbbf24; text-decoration: none;">${STORE_EMAIL}</a><br>
            WhatsApp: +244 973 929 712<br>
            Site: <a href="https://recargas.morasio.shop" style="color: #fbbf24; text-decoration: none;">https://recargas.morasio.shop</a>
          </p>
          <p style="color: #6b7280; font-size: 10px; margin: 15px 0 0 0;">
            Este é um e-mail automático. Não responda a esta mensagem.
          </p>
        </td>
      </tr>

    </table>
  </center>
</body>
</html>
  `;
}

// Mantemos a função text caso o cliente do utilizador não suporte HTML de todo.
export function generateEmailText(data: EmailTemplateData): string {
  // ... (Pode manter o código original da sua função de texto aqui)
  return `Pedido #${data.orderNumber} - ${statusConfig[data.status].title}\nTotal: ${formatPrice(data.totalAmount)}`; 
}
