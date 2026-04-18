/**
 * Email Templates para MD Recargas
 * Templates profissionais e responsivos com estilo gamer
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
    description: "Seu pedido foi recebido com sucesso! Estamos processando sua solicitação.",
    color: "#f59e0b",
  },
  paid: {
    title: "Pagamento Confirmado ✓",
    description: "Recebemos seu pagamento! Seu pedido está sendo preparado.",
    color: "#10b981",
  },
  processing: {
    title: "Em Processamento 🚀",
    description: "Seu pedido está sendo processado. Você receberá em breve!",
    color: "#3b82f6",
  },
  completed: {
    title: "Pedido Completo ✅",
    description: "Seu pedido foi concluído com sucesso! Obrigado pela compra.",
    color: "#10b981",
  },
  cancelled: {
    title: "Pedido Cancelado ❌",
    description: "Seu pedido foi cancelado. Entre em contato conosco se tiver dúvidas.",
    color: "#ef4444",
  },
  refunded: {
    title: "Reembolso Processado 💰",
    description: "Seu reembolso foi processado com sucesso.",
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
    <tr style="border-bottom: 1px solid #e5e7eb;">
      <td style="padding: 12px; text-align: left;">
        <div style="font-weight: 600; color: ${PRIMARY_COLOR};">${item.productName}</div>
        <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">
          Jogo: ${item.gameName}
          ${item.playerId ? `<br/>ID: ${item.playerId}` : ""}
          ${item.playerNickname ? `<br/>Nickname: ${item.playerNickname}` : ""}
        </div>
      </td>
      <td style="padding: 12px; text-align: center; color: #6b7280;">
        ${item.quantity}x
      </td>
      <td style="padding: 12px; text-align: right; font-weight: 600; color: ${ACCENT_COLOR};">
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
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
    .header { background: linear-gradient(135deg, ${PRIMARY_COLOR} 0%, #374151 100%); padding: 30px 20px; text-align: center; }
    .logo { height: 50px; margin-bottom: 15px; }
    .status-banner { background-color: ${statusInfo.color}; color: white; padding: 20px; text-align: center; }
    .status-title { font-size: 24px; font-weight: bold; margin: 0; }
    .status-description { font-size: 14px; margin: 8px 0 0 0; opacity: 0.95; }
    .content { padding: 30px 20px; }
    .greeting { font-size: 18px; font-weight: 600; color: ${PRIMARY_COLOR}; margin: 0 0 15px 0; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 14px; font-weight: 700; color: ${ACCENT_COLOR}; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 12px 0; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
    .info-item { background-color: #f9fafb; padding: 12px; border-radius: 6px; }
    .info-label { font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600; margin-bottom: 4px; }
    .info-value { font-size: 14px; color: ${PRIMARY_COLOR}; font-weight: 600; }
    .items-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
    .items-table th { background-color: #f3f4f6; padding: 12px; text-align: left; font-weight: 600; color: ${PRIMARY_COLOR}; font-size: 12px; text-transform: uppercase; }
    .total-row { background-color: #f9fafb; padding: 15px 12px; font-weight: 700; color: ${ACCENT_COLOR}; font-size: 16px; display: flex; justify-content: space-between; }
    .cta-button { display: inline-block; background-color: ${ACCENT_COLOR}; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: 600; margin: 15px 0; }
    .cta-button:hover { background-color: #e55a2b; }
    .footer { background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb; }
    .footer-text { font-size: 12px; color: #6b7280; margin: 8px 0; }
    .contact-info { font-size: 12px; color: #6b7280; }
    .contact-link { color: ${ACCENT_COLOR}; text-decoration: none; font-weight: 600; }
    .divider { height: 1px; background-color: #e5e7eb; margin: 20px 0; }
    .warning-box { background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin: 15px 0; font-size: 13px; color: #92400e; }
    .success-box { background-color: #d1fae5; border-left: 4px solid #10b981; padding: 12px; border-radius: 4px; margin: 15px 0; font-size: 13px; color: #065f46; }
    @media (max-width: 600px) {
      .info-grid { grid-template-columns: 1fr; }
      .content { padding: 20px 15px; }
      .header { padding: 20px 15px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <img src="${STORE_LOGO}" alt="${STORE_NAME}" class="logo">
      <h1 style="color: white; margin: 0; font-size: 28px;">${STORE_NAME}</h1>
    </div>

    <!-- Status Banner -->
    <div class="status-banner">
      <p class="status-title">${statusInfo.title}</p>
      <p class="status-description">${statusInfo.description}</p>
    </div>

    <!-- Main Content -->
    <div class="content">
      <p class="greeting">Olá, ${data.customerName}! 👋</p>

      <!-- Order Info Section -->
      <div class="section">
        <p class="section-title">📋 Detalhes do Pedido</p>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Número do Pedido</div>
            <div class="info-value">#${data.orderNumber}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Estado</div>
            <div class="info-value" style="color: ${statusInfo.color};">${statusMessages[data.status].title.split(" ")[0]}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Valor Total</div>
            <div class="info-value" style="color: ${ACCENT_COLOR};">${formatPrice(data.totalAmount)}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Método de Pagamento</div>
            <div class="info-value">${data.paymentMethod || "N/A"}</div>
          </div>
        </div>
      </div>

      <!-- Items Section -->
      <div class="section">
        <p class="section-title">🎮 Itens do Pedido</p>
        <table class="items-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Qtd</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            ${generateItemsHTML(data.items)}
          </tbody>
        </table>
        <div class="total-row">
          <span>Total:</span>
          <span>${formatPrice(data.totalAmount)}</span>
        </div>
      </div>

      <!-- Delivery Info (if applicable) -->
      ${
        data.deliveryAddress
          ? `
      <div class="section">
        <p class="section-title">🚚 Informações de Entrega</p>
        <div class="info-grid">
          <div class="info-item" style="grid-column: 1 / -1;">
            <div class="info-label">Endereço</div>
            <div class="info-value">${data.deliveryAddress}</div>
          </div>
          ${
            data.deliveryDate
              ? `
          <div class="info-item">
            <div class="info-label">Data Preferida</div>
            <div class="info-value">${data.deliveryDate}</div>
          </div>
          `
              : ""
          }
        </div>
      </div>
      `
          : ""
      }

      <!-- Status-specific messages -->
      ${
        data.status === "pending"
          ? `
      <div class="warning-box">
        ⏳ Seu pedido está aguardando confirmação de pagamento. Após confirmarmos o pagamento, começaremos o processamento imediatamente.
      </div>
      `
          : ""
      }

      ${
        data.status === "paid"
          ? `
      <div class="success-box">
        ✓ Pagamento confirmado! Seu pedido está na fila de processamento e será completado em breve.
      </div>
      `
          : ""
      }

      ${
        data.status === "processing"
          ? `
      <div class="success-box">
        🚀 Seu pedido está sendo processado. Você receberá uma notificação quando estiver pronto!
      </div>
      `
          : ""
      }

      ${
        data.status === "completed"
          ? `
      <div class="success-box">
        ✅ Pedido concluído com sucesso! Obrigado por escolher a ${STORE_NAME}. Aproveite sua compra!
      </div>
      `
          : ""
      }

      <!-- Tracking Link -->
      <div style="text-align: center; margin: 25px 0;">
        <a href="${trackingLink}" class="cta-button">🔍 Acompanhar Pedido</a>
      </div>

      <!-- Notes -->
      ${
        data.notes
          ? `
      <div class="section">
        <p class="section-title">📝 Observações</p>
        <div style="background-color: #f9fafb; padding: 12px; border-radius: 6px; color: #6b7280; font-size: 14px;">
          ${data.notes}
        </div>
      </div>
      `
          : ""
      }

      <!-- Customer Info -->
      <div class="section">
        <p class="section-title">👤 Seus Dados</p>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Nome</div>
            <div class="info-value">${data.customerName}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Telefone</div>
            <div class="info-value">${data.customerPhone || "N/A"}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Email</div>
            <div class="info-value">${data.customerEmail || "N/A"}</div>
          </div>
        </div>
      </div>

      <div class="divider"></div>

      <!-- Help Section -->
      <div style="background-color: #f0f9ff; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0; font-weight: 600; color: ${PRIMARY_COLOR};">Precisa de ajuda? 💬</p>
        <p style="margin: 0; font-size: 13px; color: #6b7280;">
          Entre em contato conosco via WhatsApp, telefone ou email. Estamos aqui para ajudar!
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p style="margin: 0; font-weight: 600; color: ${PRIMARY_COLOR};">${STORE_NAME}</p>
      <div class="contact-info">
        <p style="margin: 8px 0;">
          📞 <a href="tel:${STORE_PHONE}" class="contact-link">${STORE_PHONE}</a> |
          💬 <a href="https://wa.me/${STORE_WHATSAPP}" class="contact-link">WhatsApp</a>
        </p>
        <p style="margin: 8px 0;">
          📧 <a href="mailto:${STORE_EMAIL}" class="contact-link">${STORE_EMAIL}</a>
        </p>
      </div>
      <div class="divider" style="margin: 12px 0;"></div>
      <p class="footer-text">
        Este é um email automático. Por favor, não responda diretamente. Use os contactos acima para nos alcançar.
      </p>
      <p class="footer-text">
        © ${new Date().getFullYear()} ${STORE_NAME}. Todos os direitos reservados.
      </p>
    </div>
  </div>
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
