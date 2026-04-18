import { useState, useEffect } from "react";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Mail, Loader2, Search, Eye, Copy, Send } from "lucide-react";
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_WHATSAPP } from "@/const";

const EMAIL_TEMPLATES = {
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

interface OrderData {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: Array<{ productName: string; quantity: number; price: number; gameName: string; playerId?: string; playerNickname?: string }>;
  paymentMethod: string;
  createdAt: Date;
  deliveryAddress?: string;
  deliveryDate?: string;
}

export default function AdminEmailGenerator() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [emailStatus, setEmailStatus] = useState<keyof typeof EMAIL_TEMPLATES>("pending");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const sendEmailMutation = trpc.admin.notifications.sendEmail.useMutation();
  const utils = trpc.useUtils();

  // Buscar dados do pedido
  const handleSearchOrder = async () => {
    if (!orderNumber.trim()) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }

    setIsSearching(true);
    try {
      const data = await utils.admin.notifications.getOrderData.fetch({ orderNumber });
      setOrderData(data);
      setCustomEmail(data.customerEmail);
      generateEmailContent(data, emailStatus);
      toast.success("Pedido carregado com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Pedido não encontrado");
      setOrderData(null);
    } finally {
      setIsSearching(false);
    }
  };

  // Gerar conteúdo do email baseado no estado
  const generateEmailContent = (order: OrderData, status: keyof typeof EMAIL_TEMPLATES) => {
    const statusInfo = EMAIL_TEMPLATES[status];
    const statusLabels: Record<string, string> = {
      pending: "Pedido Recebido",
      paid: "Pagamento Confirmado",
      processing: "Pedido em Processamento",
      completed: "Pedido Concluído",
      cancelled: "Pedido Cancelado",
      refunded: "Reembolso Processado",
    };

    const subject = `${statusLabels[status]} - Pedido #${order.orderNumber}`;
    
    const itemsList = order.items
      .map(item => {
        let text = `• ${item.productName} (${item.gameName}) - Quantidade: ${item.quantity}`;
        if (item.playerId) text += ` - ID: ${item.playerId}`;
        if (item.playerNickname) text += ` - Nickname: ${item.playerNickname}`;
        return text;
      })
      .join("\n");

    const body = `Olá, ${order.customerName}!

${statusInfo.description}

DETALHES DO PEDIDO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Número do Pedido: #${order.orderNumber}
Estado: ${statusInfo.title}
Valor Total: ${(order.totalAmount / 100).toFixed(2).replace(".", ",")} Kz
Método de Pagamento: ${order.paymentMethod}

ITENS DO PEDIDO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${itemsList}

${order.deliveryAddress ? `INFORMAÇÕES DE ENTREGA:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Endereço: ${order.deliveryAddress}
${order.deliveryDate ? `Data Preferida: ${order.deliveryDate}` : ""}

` : ""}

ACOMPANHE SEU PEDIDO:
🔗 https://recargas.morasio.shop/pedido/${order.orderNumber}

SEUS DADOS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Nome: ${order.customerName}
Telefone: ${order.customerPhone}
Email: ${order.customerEmail}

PRECISA DE AJUDA?
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📞 Telefone: ${CONTACT_PHONE}
💬 WhatsApp: https://wa.me/${CONTACT_WHATSAPP}
📧 Email: ${CONTACT_EMAIL}

---
MD Recargas © ${new Date().getFullYear()}
Este é um email automático. Por favor, não responda diretamente.`;

    setEmailSubject(subject);
    setEmailBody(body);
  };

  // Atualizar email quando o status muda
  useEffect(() => {
    if (orderData) {
      generateEmailContent(orderData, emailStatus);
    }
  }, [emailStatus]);

  // Enviar email
  const handleSendEmail = async () => {
    const email = customEmail || (orderData?.customerEmail);
    if (!email || !emailSubject.trim() || !emailBody.trim()) {
      toast.error("Por favor, preencha o email, assunto e corpo da mensagem");
      return;
    }

    setIsSendingEmail(true);
    try {
      const success = await sendEmailMutation.mutateAsync({
        to: email,
        subject: emailSubject,
        htmlBody: emailBody,
      });
      if (success) {
        toast.success("Email enviado com sucesso!");
      } else {
        toast.error("Erro ao enviar email");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar email");
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Copiar para clipboard
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência!");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Mail className="w-8 h-8" />
            Gerador de Emails Profissionais
          </h1>
          <p className="text-gray-500 mt-2">Crie e envie emails personalizados para seus clientes com base no estado do pedido</p>
        </div>

        <Tabs defaultValue="generator" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="generator">Gerador de Email</TabsTrigger>
            <TabsTrigger value="preview">Pré-visualização</TabsTrigger>
          </TabsList>

          {/* TAB 1: GERADOR */}
          <TabsContent value="generator" className="space-y-6">
            {/* Buscar Pedido */}
            <Card>
              <CardHeader>
                <CardTitle>Buscar Pedido</CardTitle>
                <CardDescription>Insira o número do pedido para preencher automaticamente os dados</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Ex: MD1713456789123"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearchOrder()}
                  />
                  <Button
                    onClick={handleSearchOrder}
                    disabled={isSearching}
                    className="gap-2"
                  >
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Buscar
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Dados do Pedido */}
            {orderData && (
              <Card className="border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="text-green-900">Dados do Pedido Carregado</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-gray-600">Cliente</p>
                      <p className="font-semibold">{orderData.customerName}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Pedido</p>
                      <p className="font-semibold">{orderData.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Telefone</p>
                      <p className="font-semibold">{orderData.customerPhone}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Email</p>
                      <p className="font-semibold">{orderData.customerEmail}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Valor Total</p>
                      <p className="font-semibold">{(orderData.totalAmount / 100).toFixed(2).replace(".", ",")} Kz</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Itens</p>
                      <p className="font-semibold">{orderData.items.length} item(ns)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Configuração de Email */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  Configurar Email
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Estado do Pedido</Label>
                  <Select value={emailStatus} onValueChange={(value) => setEmailStatus(value as keyof typeof EMAIL_TEMPLATES)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pedido Recebido ⏳</SelectItem>
                      <SelectItem value="paid">Pagamento Confirmado ✓</SelectItem>
                      <SelectItem value="processing">Em Processamento 🚀</SelectItem>
                      <SelectItem value="completed">Pedido Completo ✅</SelectItem>
                      <SelectItem value="cancelled">Pedido Cancelado ❌</SelectItem>
                      <SelectItem value="refunded">Reembolso Processado 💰</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Endereço de Email</Label>
                  <Input
                    placeholder="Ex: cliente@email.com"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Assunto do Email</Label>
                  <Input
                    placeholder="Assunto do email"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />
                  <p className="text-xs text-gray-500 mt-1">Caracteres: {emailSubject.length}</p>
                </div>

                <div>
                  <Label>Corpo da Mensagem</Label>
                  <textarea
                    placeholder="Corpo do email..."
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={10}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">Caracteres: {emailBody.length}</p>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSendEmail}
                    disabled={isSendingEmail || !orderData}
                    className="gap-2"
                  >
                    {isSendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Enviar Email
                  </Button>
                  <Button
                    onClick={() => handleCopyToClipboard(emailBody)}
                    variant="outline"
                    className="gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Copiar Corpo
                  </Button>
                  <Button
                    onClick={() => setShowPreview(!showPreview)}
                    variant="outline"
                    className="gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Pré-visualizar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: PREVIEW */}
          <TabsContent value="preview" className="space-y-6">
            {orderData ? (
              <Card>
                <CardHeader>
                  <CardTitle>Pré-visualização do Email</CardTitle>
                  <CardDescription>Visualize como o email será exibido</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 max-h-[600px] overflow-y-auto">
                    <div className="bg-white p-6 rounded-lg shadow-sm">
                      <div className="mb-4 pb-4 border-b">
                        <p className="text-xs text-gray-500">DE: MD Recargas</p>
                        <p className="text-xs text-gray-500">PARA: {customEmail || orderData.customerEmail}</p>
                        <p className="text-sm font-semibold mt-2">ASSUNTO: {emailSubject}</p>
                      </div>
                      <div className="prose prose-sm max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700">
                          {emailBody}
                        </pre>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-gray-500 text-center">Busque um pedido para visualizar a pré-visualização do email</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
