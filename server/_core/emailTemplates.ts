/**
 * Email Templates para MD Recargas
 * Templates profissionais e responsivos com estilo gamer usando Tabelas HTML (Melhor compatibilidade)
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
const STORE_PHONE = "+244 973 929 712";
const STORE_WHATSAPP = "244973929712";
const PRIMARY_COLOR = "#1f2937";
const ACCENT_COLOR = "#ff6b35";

const statusMessages: Record<string, { title: string; description: string; color: string }> = {
  pending: {
    title: "Pedido Recebido ⏳",
    description: "O seu pedido foi recebido com sucesso! Estamos a aguardar a confirmação.",
    color: "#f59e0b",
  },
  paid: {
    title: "Pagamento Confirmado ✓",
    description: "Recebemos o seu pagamento! O seu pedido está a ser preparado.",
    color: "#10b981",
  },
  processing: {
    title: "Em Processamento 🚀",
    description: "O seu pedido está a ser processado. Receberá os seus itens em breve!",
    color: "#3b82f6",
  },
  completed: {
    title: "Pedido Completo ✅",
    description: "O seu pedido foi concluído com sucesso! Obrigado pela preferência.",
    color: "#10b981",
  },
  cancelled: {
    title: "Pedido Cancelado ❌",
    description: "O seu pedido foi cancelado. Entre em contacto connosco se tiver dúvidas.",
    color: "#ef4444",
  },
  refunded: {
    title: "Reembolso Processado 💰",
    description: "O seu reembolso foi processado com sucesso.",
    color: "#8b5cf6",
  },
};

function formatPrice(cents: number): string {
  return `${(cents / 100).toFixed(2).replace(".", ",")} Kz`;
}

function generateItemsHTML(items: EmailTemplateData["items"]): string {
  return items
    .map(
      (item) => `
    <tr>
      <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: left;">
        <div style="font-weight: bold; color: ${PRIMARY_COLOR}; font-size: 15px;">${item.productName}</div>
        <div style="font-size: 13px; color: #6b7280; margin-top: 4px;">
          Jogo: <strong>${item.gameName}</strong>
          ${item.playerId ? `<br/>ID: ${item.playerId}` : ""}
          ${item.playerNickname ? `<br/>Nickname: ${item.playerNickname}` : ""}
        </div>
      </td>
      <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #4b5563; font-weight: bold;">
        ${item.quantity}x
      </td>
      <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: bold; color: ${ACCENT_COLOR};">
        ${formatPrice(item.productPrice * item.quantity)}
      </td>
    </tr>
  `
    )
    .join("");
}

export function generateEmailSubject(status: EmailTemplateData["status"], orderNumber: string): string {
  const statusLabels: Record<string, string> = {
    pending: "Pedido Recebido",
    paid: "Pagamento Confirmado",
    processing: "Pedido em Processamento",
    completed: "Pedido Concluído",
    cancelled: "Pedido Cancelado",
    refunded: "Reembolso Processado",
  };

  return `${statusLabels[status]} - Pedido #${orderNumber}`;
}

export function generateEmailHTML(data: EmailTemplateData): string {
  const statusInfo = statusMessages[data.status];
  const trackingLink = data.trackingLink || `https://recargas.morasio.shop/pedido/${data.orderNumber}`;

  return `
<!DOCTYPE html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${generateEmailSubject(data.status, data.orderNumber)}</title>
  <style>
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Helvetica, Arial, sans-serif; background-color: #f3f4f6; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
    a { text-decoration: none; }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6;">
  <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="600" border="0" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); margin: 0 auto; max-width: 600px;">
          
          <tr>
            <td align="center" style="background: linear-gradient(135deg, ${PRIMARY_COLOR} 0%, #111827 100%); padding: 30px 20px;">
              <img src="${STORE_LOGO}" alt="${STORE_NAME}" style="height: 60px; display: block; margin-bottom: 10px;">
            </td>
          </tr>

          <tr>
            <td align="center" style="background-color: ${statusInfo.color}; padding: 15px 20px; color: #ffffff;">
              <h2 style="margin: 0; font-size: 22px; font-weight: bold;">${statusInfo.title}</h2>
              <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">${statusInfo.description}</p>
            </td>
          </tr>

          <tr>
            <td style="padding: 30px 40px;">
              <p style="font-size: 18px; font-weight: 600; color: ${PRIMARY_COLOR}; margin: 0 0 20px 0;">Olá, ${data.customerName}! 👋</p>

              <h3 style="font-size: 14px; color: ${ACCENT_COLOR}; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 10px 0; border-bottom: 2px solid #f3f4f6; padding-bottom: 5px;">📋 Detalhes do Pedido</h3>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 25px;">
                <tr>
                  <td width="50%" valign="top" style="padding: 10px; background-color: #f9fafb; border-radius: 6px 0 0 6px;">
                    <p style="margin: 0; font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: bold;">Número do Pedido</p>
                    <p style="margin: 2px 0 0 0; font-size: 15px; color: ${PRIMARY_COLOR}; font-weight: bold;">#${data.orderNumber}</p>
                  </td>
                  <td width="50%" valign="top" style="padding: 10px; background-color: #f9fafb; border-radius: 0 6px 6px 0; border-left: 2px solid #ffffff;">
                    <p style="margin: 0; font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: bold;">Estado</p>
                    <p style="margin: 2px 0 0 0; font-size: 15px; color: ${statusInfo.color}; font-weight: bold;">${statusMessages[data.status].title.split(" ")[0]}</p>
                  </td>
                </tr>
                <tr>
                  <td width="50%" valign="top" style="padding: 10px; background-color: #f9fafb; border-radius: 6px 0 0 6px; margin-top: 2px;">
                    <p style="margin: 0; font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: bold;">Valor Total</p>
                    <p style="margin: 2px 0 0 0; font-size: 15px; color: ${ACCENT_COLOR}; font-weight: bold;">${formatPrice(data.totalAmount)}</p>
                  </td>
                  <td width="50%" valign="top" style="padding: 10px; background-color: #f9fafb; border-radius: 0 6px 6px 0; border-left: 2px solid #ffffff; margin-top: 2px;">
                    <p style="margin: 0; font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: bold;">Método de Pagamento</p>
                    <p style="margin: 2px 0 0 0; font-size: 15px; color: ${PRIMARY_COLOR}; font-weight: bold;">${data.paymentMethod || "N/A"}</p>
                  </td>
                </tr>
              </table>

              <h3 style="font-size: 14px; color: ${ACCENT_COLOR}; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 10px 0; border-bottom: 2px solid #f3f4f6; padding-bottom: 5px;">🎮 Itens do Pedido</h3>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 10px; border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden;">
                <thead>
                  <tr>
                    <th align="left" style="background-color: #f3f4f6; padding: 12px 15px; color: ${PRIMARY_COLOR}; font-size: 12px; text-transform: uppercase;">Produto</th>
                    <th align="center" style="background-color: #f3f4f6; padding: 12px 15px; color: ${PRIMARY_COLOR}; font-size: 12px; text-transform: uppercase;">Qtd</th>
                    <th align="right" style="background-color: #f3f4f6; padding: 12px 15px; color: ${PRIMARY_COLOR}; font-size: 12px; text-transform: uppercase;">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  ${generateItemsHTML(data.items)}
                </tbody>
              </table>
              
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 25px;">
                <tr>
                  <td align="right" style="padding: 15px; background-color: #f9fafb; border-radius: 6px;">
                    <span style="font-size: 14px; color: #6b7280; font-weight: bold; margin-right: 15px;">TOTAL:</span>
                    <span style="font-size: 20px; color: ${ACCENT_COLOR}; font-weight: bold;">${formatPrice(data.totalAmount)}</span>
                  </td>
                </tr>
              </table>

              ${data.status === "pending" ? `
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; background-color: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 4px;">
                <tr><td style="padding: 15px; font-size: 13px; color: #92400e; line-height: 1.5;">⏳ O seu pedido aguarda confirmação de pagamento. Após a confirmação, começaremos o processamento imediatamente.</td></tr>
              </table>` : ""}
              ${data.status === "paid" ? `
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; background-color: #ecfdf5; border-left: 4px solid #10b981; border-radius: 4px;">
                <tr><td style="padding: 15px; font-size: 13px; color: #065f46; line-height: 1.5;">✓ Pagamento confirmado! O seu pedido está na fila e será concluído em breve.</td></tr>
              </table>` : ""}
              ${data.status === "processing" ? `
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; background-color: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 4px;">
                <tr><td style="padding: 15px; font-size: 13px; color: #1e40af; line-height: 1.5;">🚀 O seu pedido está a ser processado. Receberá uma notificação quando estiver pronto!</td></tr>
              </table>` : ""}

              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 30px;">
                <tr>
                  <td align="center">
                    <a href="${trackingLink}" style="display: inline-block; background-color: ${ACCENT_COLOR}; color: #ffffff; font-size: 16px; font-weight: bold; text-decoration: none; padding: 14px 35px; border-radius: 6px; text-transform: uppercase; letter-spacing: 1px;">🔍 Acompanhar Pedido</a>
                  </td>
                </tr>
              </table>

              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0 0 20px 0;" />

              <h3 style="font-size: 14px; color: ${ACCENT_COLOR}; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 10px 0;">👤 Os Seus Dados</h3>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 25px; background-color: #f9fafb; border-radius: 6px; padding: 15px;">
                <tr>
                  <td style="padding: 5px 15px;">
                    <p style="margin: 0; font-size: 12px; color: #6b7280; font-weight: bold;">Nome:</p>
                    <p style="margin: 0 0 10px 0; font-size: 14px; color: ${PRIMARY_COLOR}; font-weight: 500;">${data.customerName}</p>
                    <p style="margin: 0; font-size: 12px; color: #6b7280; font-weight: bold;">Email:</p>
                    <p style="margin: 0 0 10px 0; font-size: 14px; color: ${PRIMARY_COLOR}; font-weight: 500;">${data.customerEmail || "N/A"}</p>
                    <p style="margin: 0; font-size: 12px; color: #6b7280; font-weight: bold;">Telefone:</p>
                    <p style="margin: 0; font-size: 14px; color: ${PRIMARY_COLOR}; font-weight: 500;">${data.customerPhone || "N/A"}</p>
                  </td>
                </tr>
              </table>

              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f0f9ff; border-radius: 6px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <p style="margin: 0 0 10px 0; font-size: 16px; font-weight: bold; color: #0369a1;">Precisa de ajuda? 💬</p>
                    <p style="margin: 0; font-size: 13px; color: #0c4a6e;">Entre em contacto via <a href="https://wa.me/${STORE_WHATSAPP}" style="color: ${ACCENT_COLOR}; font-weight: bold; text-decoration: underline;">WhatsApp</a>, telefone ou email.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="background-color: #f9fafb; padding: 30px 20px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 15px 0; font-size: 18px; font-weight: bold; color: ${PRIMARY_COLOR};">${STORE_NAME}</p>
              
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280;">
                📞 <a href="tel:${STORE_PHONE}" style="color: ${ACCENT_COLOR}; text-decoration: none; font-weight: bold;">${STORE_PHONE}</a> &nbsp;|&nbsp; 
                📧 <a href="mailto:${STORE_EMAIL}" style="color: ${ACCENT_COLOR}; text-decoration: none; font-weight: bold;">${STORE_EMAIL}</a>
              </p>
              
              <p style="margin: 20px 0 0 0; font-size: 11px; color: #9ca3af; line-height: 1.5;">
                Este é um email automático. Por favor, não responda diretamente.<br>
                © ${new Date().getFullYear()} ${STORE_NAME}. Todos os direitos reservados.
              </p>
            </td>
          </tr>

        </table>
        </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export function generateEmailText(data: EmailTemplateData): string {
  const itemsList = data.items
    .map((item) => {
      let text = `• ${item.productName} (${item.gameName}) - Quantidade: ${item.quantity} - ${formatPrice(item.productPrice * item.quantity)}`;
      if (item.playerId) text += ` - ID: ${item.playerId}`;
      if (item.playerNickname) text += ` - Nickname: ${item.playerNickname}`;
      return text;
    })
    .join("\n");

  return `
${STORE_NAME}
Número do Pedido: #${data.orderNumber}
Estado: ${statusMessages[data.status].title}

Olá, ${data.customerName}!

${statusMessages[data.status].description}

DETALHES DO PEDIDO:
- Número: #${data.orderNumber}
- Valor Total: ${formatPrice(data.totalAmount)}
- Método de Pagamento: ${data.paymentMethod || "N/A"}

ITENS:
${itemsList}

${data.deliveryAddress ? `ENTREGA:\n${data.deliveryAddress}\n${data.deliveryDate ? `Data Preferida: ${data.deliveryDate}\n` : ""}` : ""}

ACOMPANHE SEU PEDIDO:
${data.trackingLink || `https://recargas.morasio.shop/pedido/${data.orderNumber}`}

SEUS DADOS:
- Nome: ${data.customerName}
- Telefone: ${data.customerPhone || "N/A"}
- Email: ${data.customerEmail || "N/A"}

PRECISA DE AJUDA?
Telefone: ${STORE_PHONE}
WhatsApp: https://wa.me/${STORE_WHATSAPP}
Email: ${STORE_EMAIL}

---
${STORE_NAME} © ${new Date().getFullYear()}
Este é um email automático. Por favor, não responda diretamente.
  `;
}
