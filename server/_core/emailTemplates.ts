export interface EmailTemplateData {
  customerName: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  paymentReference?: string;
  items?: Array<{ name?: string; productName?: string; quantity: number; productPrice: number }>;
}

export function generateEmailSubject(status: string, orderNumber: string): string {
  switch (status) {
    case 'paid':
      return `✅ Pagamento Confirmado - Pedido #${orderNumber} | MD Recargas`;
    case 'processing':
      return `⚙️ Em Processamento - Pedido #${orderNumber} | MD Recargas`;
    case 'completed':
      return `🚀 Entrega Concluída - Pedido #${orderNumber} | MD Recargas`;
    case 'cancelled':
      return `❌ Pedido Cancelado - #${orderNumber} | MD Recargas`;
    default:
      return `⏳ Aguardando Pagamento - Pedido #${orderNumber} | MD Recargas`;
  }
}

export function generateEmailText(data: EmailTemplateData): string {
  const statusLabels: Record<string, string> = {
    pending: 'AGUARDANDO PAGAMENTO',
    paid: 'PAGO E CONFIRMADO',
    processing: 'EM PROCESSAMENTO',
    completed: 'ENTREGA CONCLUÍDA',
    cancelled: 'CANCELADO',
  };
  const status = statusLabels[data.status] || data.status.toUpperCase();
  const formattedTotal = (data.totalAmount / 100).toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' });
  
  let itemsText = '';
  if (data.items && data.items.length > 0) {
    itemsText = data.items.map(item => `- ${item.quantity}x ${item.productName || item.name}: ${(item.productPrice / 100).toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}`).join('\n');
  }

  return `
MD RECARGAS - ATUALIZAÇÃO DE PEDIDO
----------------------------------
Olá, ${data.customerName}!

O estado do seu pedido #${data.orderNumber} foi atualizado para: ${status}.

DETALHES:
- Método: ${data.paymentMethod.toUpperCase()}
${data.paymentReference ? `- Referência: ${data.paymentReference}` : ''}
- Total: ${formattedTotal}

ITENS:
${itemsText || 'Consulte no site.'}

Acompanhe em: https://recargas.morasio.shop/pedido/${data.orderNumber}
Dúvidas? WhatsApp: +244 973 929 712
  `.trim();
}

export function generateEmailHTML(data: EmailTemplateData): string {
  const statusLabels: Record<string, { text: string; color: string }> = {
    pending: { text: 'AGUARDANDO PAGAMENTO', color: '#f5b721' },
    paid: { text: 'PAGO E CONFIRMADO', color: '#10b981' },
    processing: { text: 'EM PROCESSAMENTO', color: '#3b82f6' },
    completed: { text: 'ENTREGA CONCLUÍDA', color: '#f5b721' },
    cancelled: { text: 'CANCELADO', color: '#ef4444' },
  };

  const status = statusLabels[data.status] || { text: data.status.toUpperCase(), color: '#f5b721' };
  const formattedTotal = (data.totalAmount / 100).toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' });

  const itemsHtml = data.items && data.items.length > 0 
    ? data.items.map(item => `
        <div style="padding: 12px 0; border-bottom: 1px solid #333; display: flex; justify-content: space-between;">
          <span style="color: #fbfaf6;">${item.quantity}x ${item.productName || item.name}</span>
          <span style="color: #f5b721; font-weight: bold;">${(item.productPrice / 100).toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}</span>
        </div>
      `).join('')
    : `<div style="padding: 12px 0; color: #888; font-style: italic;">Consulte os detalhes no site.</div>`;

  return `
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Manrope:wght@400;700&display=swap');
    body { font-family: 'Manrope', Arial, sans-serif; background-color: #171717; color: #f8f6f0; margin: 0; padding: 0; }
    .wrapper { background-color: #171717; padding: 40px 20px; }
    .container { max-width: 600px; margin: 0 auto; background-color: #1a1a1a; border-radius: 16px; border: 1px solid #333; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    .header { background-color: #111; padding: 32px; text-align: center; border-bottom: 3px solid #f5b721; }
    .logo { height: 50px; margin-bottom: 10px; }
    .content { padding: 40px; }
    .status-badge { display: inline-block; padding: 8px 16px; background-color: ${status.color}; color: #171717; font-weight: 800; border-radius: 4px; font-size: 12px; letter-spacing: 1px; margin-bottom: 24px; font-family: 'Barlow Condensed', sans-serif; }
    .greeting { font-size: 20px; font-weight: 700; margin-bottom: 16px; color: #fbfaf6; }
    .message { line-height: 1.6; color: #a1a1aa; margin-bottom: 32px; }
    .order-box { background-color: #262626; border-radius: 12px; padding: 24px; margin-bottom: 32px; border: 1px solid #333; }
    .order-title { font-family: 'Barlow Condensed', sans-serif; font-size: 18px; color: #f5b721; margin-bottom: 16px; border-bottom: 1px solid #444; padding-bottom: 8px; }
    .detail-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
    .detail-label { color: #888; }
    .detail-value { color: #fbfaf6; font-weight: 700; }
    .payment-ref { font-size: 24px; color: #f5b721; font-weight: 800; text-align: center; padding: 16px; background: #111; border-radius: 8px; margin: 16px 0; border: 1px dashed #f5b721; }
    .btn { display: block; padding: 18px; background-color: #f5b721; color: #171717 !important; text-decoration: none; font-weight: 800; border-radius: 8px; text-align: center; font-family: 'Barlow Condensed', sans-serif; font-size: 18px; letter-spacing: 1px; transition: all 0.3s; }
    .footer { text-align: center; padding: 32px; color: #666; font-size: 12px; background-color: #111; }
    .social-links { margin-top: 16px; }
    .social-links a { color: #f5b721; text-decoration: none; margin: 0 10px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <img src="https://i.postimg.cc/br7rzzVH/MD-Recargas.png" alt="MD Recargas" class="logo">
      </div>
      <div class="content">
        <div class="status-badge">${status.text}</div>
        <div class="greeting">Olá, ${data.customerName}!</div>
        <p class="message">O estado do seu pedido na <strong>MD Recargas</strong> foi atualizado. Confira os detalhes abaixo para prosseguir com a sua recarga ou acompanhar a entrega.</p>
        
        <div class="order-box">
          <div class="order-title">DETALHES DO PEDIDO #${data.orderNumber}</div>
          <div class="detail-row">
            <span class="detail-label">Método de Pagamento:</span>
            <span class="detail-value">${data.paymentMethod.toUpperCase()}</span>
          </div>
          
          ${data.paymentReference ? `
            <div style="margin-top: 20px; text-align: center;">
              <span class="detail-label">REFERÊNCIA DE PAGAMENTO</span>
              <div class="payment-ref">${data.paymentReference}</div>
              <p style="font-size: 11px; color: #666;">Use esta referência na descrição da sua transferência ou depósito.</p>
            </div>
          ` : ''}

          <div style="margin-top: 24px;">
            <div class="detail-label" style="margin-bottom: 12px;">ITENS:</div>
            ${itemsHtml}
          </div>

          <div style="margin-top: 24px; display: flex; justify-content: space-between; font-size: 18px; font-weight: 800;">
            <span style="color: #fbfaf6;">TOTAL</span>
            <span style="color: #f5b721;">${formattedTotal}</span>
          </div>
        </div>

        <a href="https://recargas.morasio.shop/pedido/${data.orderNumber}" class="btn">ACOMPANHAR PEDIDO AGORA</a>
        
        <p style="text-align: center; margin-top: 24px; font-size: 13px; color: #666;">
          Dúvidas? Fale connosco pelo WhatsApp: <br>
          <a href="https://wa.me/244973929712" style="color: #f5b721; text-decoration: none; font-weight: 700;">+244 973 929 712</a>
        </p>
      </div>
      <div class="footer">
        <p>&copy; 2026 MD Recargas. Todos os direitos reservados.</p>
        <p>Sua plataforma editorial de recargas e gift cards em Angola.</p>
        <div class="social-links">
          <a href="https://recargas.morasio.shop/produtos">LOJA</a>
          <a href="https://recargas.morasio.shop/blog">BLOG</a>
          <a href="https://recargas.morasio.shop/suporte">SUPORTE</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
