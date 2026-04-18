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

// IMPORTANTE: Importe o ficheiro de templates que criámos!
// Ajuste o caminho "./emailTemplates" conforme a estrutura do seu projeto
import { generateEmailHTML, generateEmailText, generateEmailSubject, EmailTemplateData } from "../../../../server/_core/emailTemplates";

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
  const [emailStatus, setEmailStatus] = useState<EmailTemplateData["status"]>("pending");
  const [emailSubjectState, setEmailSubjectState] = useState("");
  
  // Separamos o texto simples (para pre-visualizar) do HTML real (para enviar)
  const [emailTextBody, setEmailTextBody] = useState(""); 
  const [emailHtmlBody, setEmailHtmlBody] = useState(""); 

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

  // Gerar conteúdo usando o nosso emailTemplates.ts
  const generateEmailContent = (order: OrderData, status: EmailTemplateData["status"]) => {
    
    // 1. Mapear os dados do banco para o formato esperado pelo Template
    const templateData: EmailTemplateData = {
      customerName: order.customerName,
      orderNumber: order.orderNumber,
      status: status,
      totalAmount: order.totalAmount,
      items: order.items.map(item => ({
        productName: item.productName,
        gameName: item.gameName,
        quantity: item.quantity,
        productPrice: item.price,
        playerId: item.playerId,
        playerNickname: item.playerNickname,
      })),
      paymentMethod: order.paymentMethod,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      deliveryAddress: order.deliveryAddress,
      deliveryDate: order.deliveryDate,
    };

    // 2. Gerar Assunto, Texto e HTML através das funções isoladas
    const subject = generateEmailSubject(status, order.orderNumber);
    const textVersion = generateEmailText(templateData);
    const htmlVersion = generateEmailHTML(templateData);

    setEmailSubjectState(subject);
    setEmailTextBody(textVersion); // Para exibir no preview do textarea
    setEmailHtmlBody(htmlVersion); // O HTML verdadeiro que será enviado
  };

  // Atualizar email quando o status muda
  useEffect(() => {
    if (orderData) {
      generateEmailContent(orderData, emailStatus);
    }
  }, [emailStatus, orderData]);

  // Enviar email
  const handleSendEmail = async () => {
    const email = customEmail || (orderData?.customerEmail);
    if (!email || !emailSubjectState.trim() || !emailHtmlBody.trim()) {
      toast.error("Por favor, preencha todos os dados");
      return;
    }

    setIsSendingEmail(true);
    try {
      const success = await sendEmailMutation.mutateAsync({
        to: email,
        subject: emailSubjectState,
        // ENVIA O HTML VERDADEIRO AQUI:
        htmlBody: emailHtmlBody, 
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
                  <Button onClick={handleSearchOrder} disabled={isSearching} className="gap-2">
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Buscar
                  </Button>
                </div>
              </CardContent>
            </Card>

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
                  <Select value={emailStatus} onValueChange={(value) => setEmailStatus(value as EmailTemplateData["status"])}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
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
                  <Input value={customEmail} onChange={(e) => setCustomEmail(e.target.value)} />
                </div>

                <div>
                  <Label>Assunto do Email</Label>
                  <Input value={emailSubjectState} onChange={(e) => setEmailSubjectState(e.target.value)} />
                </div>

                {/* Exibimos o texto simples para edição rápida (opcional) mas enviaremos o HTML */}
                <div>
                  <Label>Corpo da Mensagem (Versão Texto)</Label>
                  <textarea
                    value={emailTextBody}
                    onChange={(e) => setEmailTextBody(e.target.value)}
                    rows={10}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleSendEmail} disabled={isSendingEmail || !orderData} className="gap-2">
                    {isSendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Enviar Email
                  </Button>
                  <Button onClick={() => handleCopyToClipboard(emailHtmlBody)} variant="outline" className="gap-2">
                    <Copy className="w-4 h-4" />
                    Copiar HTML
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
                  <CardTitle>Pré-visualização Real do HTML</CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Iframe permite renderizar o HTML exato como num cliente de email */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <iframe 
                      srcDoc={emailHtmlBody} 
                      className="w-full h-[600px] border-none"
                      title="Email Preview"
                    />
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card><CardContent className="pt-6 text-center text-gray-500">Busque um pedido</CardContent></Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
