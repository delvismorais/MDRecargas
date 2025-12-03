// Patch para adicionar notificações ao cliente na criação de pedido
// Substitua a função create em orders router com esta versão

create: publicProcedure
  .input(z.object({
    customerName: z.string(),
    customerEmail: z.string().email().optional(),
    customerPhone: z.string(),
    playerId: z.string(),
    playerNickname: z.string().optional(),
    gameName: z.string(),
    productId: z.number(),
    productName: z.string(),
    productPrice: z.number(),
    quantity: z.number().default(1),
    totalAmount: z.number(),
    paymentMethod: z.enum(["express", "paypay", "unitel", "iban_bai", "iban_bfa", "presencial", "whatsapp"]),
    notes: z.string().optional(),
    proofUrl: z.string().optional(),
  }))
  .mutation(async ({ input, ctx }) => {
    try {
      const { createOrder } = await import("./db");
      const { notifyOwner } = await import("./_core/notification");
      const { sendEmail } = await import("./_core/email");
      const { sendWhatsappMessage } = await import("./_core/whatsapp");
      
      // Generate order number
      const orderNumber = `MD${Date.now()}${Math.floor(Math.random() * 1000)}`;
      
      const orderData = {
        ...input,
        orderNumber,
        userId: ctx.user?.id ?? null,
        status: "pending" as const,
      };
      
      await createOrder(orderData);
      
      // Notify owner
      const paymentMethodNames: Record<string, string> = {
        express: "Express",
        paypay: "PayPay AO",
        unitel: "Unitel Money",
        iban_bai: "IBAN Banco Bai",
        iban_bfa: "IBAN Banco BFA",
        presencial: "Pagamento Presencial",
        whatsapp: "WhatsApp",
      };
      
      try {
        await notifyOwner({
          title: `Novo Pedido: ${orderNumber}`,
          content: `Cliente: ${input.customerName}\nJogo: ${input.gameName}\nProduto: ${input.productName}\nPreço: ${(input.totalAmount / 100).toFixed(2)} Kz\nID: ${input.playerId}\nNickname: ${input.playerNickname || "N/A"}\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\nTelefone: ${input.customerPhone}`,
        });
      } catch (notificationError) {
        console.error("Erro ao enviar notificação do pedido:", notificationError);
      }
      
      // Notify customer via email if email is provided
      if (input.customerEmail) {
        try {
          await sendEmail({
            to: input.customerEmail,
            subject: `Pedido Confirmado - ${orderNumber}`,
            text: `Olá ${input.customerName},\n\nSeu pedido foi recebido com sucesso!\n\nNúmero do Pedido: ${orderNumber}\nJogo: ${input.gameName}\nProduto: ${input.productName}\nValor: ${(input.totalAmount / 100).toFixed(2)} Kz\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\n\nAcompanhe seu pedido através do nosso site.\n\nObrigado por sua compra!\n\nMorásio Digital`,
          });
        } catch (emailError) {
          console.error("Erro ao enviar email ao cliente:", emailError);
        }
      }
      
      // Notify customer via WhatsApp if phone is provided
      if (input.customerPhone) {
        try {
          await sendWhatsappMessage({
            to: input.customerPhone,
            message: `Olá ${input.customerName}!\n\nSeu pedido foi confirmado!\n\n📦 Número do Pedido: ${orderNumber}\n🎮 Jogo: ${input.gameName}\n🛍️ Produto: ${input.productName}\n💰 Valor: ${(input.totalAmount / 100).toFixed(2)} Kz\n💳 Método: ${paymentMethodNames[input.paymentMethod]}\n\nAcompanhe seu pedido no nosso site.\n\nObrigado!`,
          });
        } catch (whatsappError) {
          console.error("Erro ao enviar WhatsApp ao cliente:", whatsappError);
        }
      }
      
      return { orderNumber };
    } catch (error) {
      console.error("Erro ao criar pedido:", error);
      throw new Error("Erro ao criar pedido. Verifique os logs para mais detalhes.");
    }
  }),
