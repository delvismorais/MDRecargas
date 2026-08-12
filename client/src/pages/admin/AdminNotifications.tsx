import { useState, useEffect } from "react";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Bell, Loader2, Search, Mail, MessageSquare, Upload, AlertCircle, CheckCircle2, XCircle } from "lucide-react";

const SMS_TEMPLATES = {
  order_status: "Olá {{nome}}, seu pedido #{{orderNumber}} está {{status}}. Acompanhe em nosso site.",
  payment: "Olá {{nome}}, recebemos seu pagamento para o pedido #{{orderNumber}}. Obrigado!",
  tracking: "Olá {{nome}}, seu pedido #{{orderNumber}} está a caminho. Rastreie em nosso site.",
  promotion: "Olá {{nome}}, temos uma promoção especial para você! Visite nosso site.",
  custom: "",
};

interface OrderData {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: Array<{ productName: string; quantity: number; price: number }>;
  paymentMethod: string;
  createdAt: Date;
  deliveryAddress: string;
}

interface Contact {
  name?: string;
  phone: string;
}

export default function AdminNotifications() {
  // Tab 1: Envio Individual
  const [orderNumber, setOrderNumber] = useState("");
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [notificationType, setNotificationType] = useState<keyof typeof SMS_TEMPLATES>("order_status");
  const [smsMessage, setSmsMessage] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [customPhone, setCustomPhone] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isSendingSms, setIsSendingSms] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [smtpTestEmail, setSmtpTestEmail] = useState("");
  const [isTestingEmail, setIsTestingEmail] = useState(false);

  // Tab 2: Campanha em Massa
  const [bulkContacts, setBulkContacts] = useState<Contact[]>([]);
  const [bulkMessageTemplate, setBulkMessageTemplate] = useState("");
  const [bulkContactType, setBulkContactType] = useState<"simple" | "personalized">("simple");
  const [bulkProgress, setBulkProgress] = useState(0);
  const [isSendingBulk, setIsSendingBulk] = useState(false);

  // Tab 3: Configurações
  const [apiKey, setApiKey] = useState("");
  const [balanceKey, setBalanceKey] = useState("");
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isTestingSms, setIsTestingSms] = useState(false);
  const [smsBalance, setSmsBalance] = useState<any>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);

  // Queries e Mutations
  const sendSmsMutation = trpc.admin.notifications.sendSms.useMutation();
  const sendEmailMutation = trpc.admin.notifications.sendEmail.useMutation();
  const testEmailMutation = trpc.admin.notifications.testEmail.useMutation();
  const sendBulkSmsMutation = trpc.admin.notifications.sendBulkSms.useMutation();
  const getSmsConfigQuery = trpc.admin.notifications.getSmsConfig.useQuery();
  const saveSmsConfigMutation = trpc.admin.notifications.saveSmsConfig.useMutation();
  const checkSmsBalanceQuery = trpc.admin.notifications.checkSmsBalance.useQuery();
  const emailStatusQuery = trpc.admin.notifications.getEmailStatus.useQuery();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (getSmsConfigQuery.data) {
      if (getSmsConfigQuery.data.apiKey) setApiKey(getSmsConfigQuery.data.apiKey);
      if (getSmsConfigQuery.data.balanceKey) setBalanceKey(getSmsConfigQuery.data.balanceKey);
    }
  }, [getSmsConfigQuery.data]);

  useEffect(() => {
    if (checkSmsBalanceQuery.data) {
      setSmsBalance(checkSmsBalanceQuery.data);
    }
  }, [checkSmsBalanceQuery.data]);

  const handleRefreshBalance = async () => {
    setIsLoadingBalance(true);
    try {
      await utils.admin.notifications.checkSmsBalance.refetch();
      toast.success("Saldo atualizado!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar saldo");
    } finally {
      setIsLoadingBalance(false);
    }
  };

  // Atualizar template de SMS ao mudar tipo
  useEffect(() => {
    if (notificationType === "custom") {
      setSmsMessage("");
    } else {
      let template = SMS_TEMPLATES[notificationType];
      if (orderData) {
        template = template
          .replace(/{{nome}}/g, orderData.customerName)
          .replace(/{{orderNumber}}/g, orderData.orderNumber)
          .replace(/{{status}}/g, orderData.status);
      }
      setSmsMessage(template);
    }
  }, [notificationType, orderData]);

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
      setCustomPhone(data.customerPhone);
      setCustomEmail(data.customerEmail);
      toast.success("Pedido carregado com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Pedido não encontrado");
      setOrderData(null);
    } finally {
      setIsSearching(false);
    }
  };

  // Enviar SMS individual
  const handleSendSms = async () => {
    const phone = customPhone || (orderData?.customerPhone);
    if (!phone || !smsMessage.trim()) {
      toast.error("Por favor, preencha o telefone e a mensagem");
      return;
    }

    setIsSendingSms(true);
    try {
      const success = await sendSmsMutation.mutateAsync({
        phoneNumber: phone,
        messageBody: smsMessage,
      });
      if (success) {
        toast.success("SMS enviado com sucesso!");
      } else {
        toast.error("Erro ao enviar SMS");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar SMS");
    } finally {
      setIsSendingSms(false);
    }
  };

  // Enviar Email individual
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

  const handleTestEmail = async () => {
    if (!smtpTestEmail.trim()) {
      toast.error("Informe o e-mail que deve receber a mensagem de teste.");
      return;
    }

    setIsTestingEmail(true);
    try {
      const result = await testEmailMutation.mutateAsync({ to: smtpTestEmail.trim() });
      toast.success(`E-mail de teste aceito pelo SMTP. ID: ${result.messageId || "confirmado"}`);
      await emailStatusQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "O SMTP não aceitou o e-mail de teste.");
    } finally {
      setIsTestingEmail(false);
    }
  };

  // Enviar ambos SMS e Email
  const handleSendBoth = async () => {
    await handleSendSms();
    await handleSendEmail();
  };

  // Processar upload de arquivo CSV/TXT
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split("\n").filter(line => line.trim());
      const contacts: Contact[] = [];

      lines.forEach(line => {
        if (bulkContactType === "simple") {
          // Apenas telefone
          const phone = line.trim();
          if (phone) contacts.push({ phone });
        } else {
          // Nome e telefone separados por vírgula ou ponto-e-vírgula
          const parts = line.split(/[,;]/).map(p => p.trim());
          if (parts.length >= 2) {
            contacts.push({ name: parts[0], phone: parts[1] });
          } else if (parts[0]) {
            contacts.push({ phone: parts[0] });
          }
        }
      });

      setBulkContacts(contacts);
      toast.success(`${contacts.length} contactos carregados`);
    } catch (error) {
      toast.error("Erro ao processar arquivo");
    }
  };

  // Enviar SMS em massa
  const handleSendBulkSms = async () => {
    if (bulkContacts.length === 0 || !bulkMessageTemplate.trim()) {
      toast.error("Por favor, carregue contactos e preencha a mensagem");
      return;
    }

    setIsSendingBulk(true);
    setBulkProgress(0);

    try {
      const results = await sendBulkSmsMutation.mutateAsync({
        contacts: bulkContacts,
        messageTemplate: bulkMessageTemplate,
      });

      const successCount = results.filter(r => r.success).length;
      toast.success(`${successCount}/${results.length} SMS enviados com sucesso!`);
      setBulkProgress(100);
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar SMS em massa");
    } finally {
      setIsSendingBulk(false);
    }
  };

  // Salvar configuração de SMS
  const handleSaveConfig = async () => {
    if (!apiKey.trim()) {
      toast.error("Por favor, insira a API Key de Envio");
      return;
    }

    setIsSavingConfig(true);
    try {
      const success = await saveSmsConfigMutation.mutateAsync({ 
        apiKey,
        balanceKey: balanceKey.trim() || undefined
      });
      if (success) {
        toast.success("Configurações salvas com sucesso!");
      } else {
        toast.error("Erro ao salvar configuração");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar configuração");
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Testar envio de SMS
  const handleTestSms = async () => {
    if (!customPhone.trim()) {
      toast.error("Por favor, insira um número de telefone para teste");
      return;
    }

    setIsTestingSms(true);
    try {
      const success = await sendSmsMutation.mutateAsync({
        phoneNumber: customPhone,
        messageBody: "Teste de SMS da Morásio Digital. Se recebeu esta mensagem, a configuração está correta!",
      });
      if (success) {
        toast.success("SMS de teste enviado com sucesso!");
      } else {
        toast.error("Erro ao enviar SMS de teste");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao enviar SMS de teste");
    } finally {
      setIsTestingSms(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bell className="w-8 h-8" />
            Notificações SMS e Email
          </h1>
          <p className="text-gray-500 mt-2">Gerencie notificações para clientes via SMS e Email</p>
        </div>

        <Tabs defaultValue="individual" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="individual">Envio Individual</TabsTrigger>
            <TabsTrigger value="bulk">Campanha em Massa</TabsTrigger>
            <TabsTrigger value="config">Configurações</TabsTrigger>
          </TabsList>

          {/* TAB 1: ENVIO INDIVIDUAL */}
          <TabsContent value="individual" className="space-y-6">
            {/* Buscar Pedido */}
            <Card>
              <CardHeader>
                <CardTitle>Buscar Pedido</CardTitle>
                <CardDescription>Insira o número do pedido para preencher automaticamente os dados do cliente</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Ex: #ORD-2024-001"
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
                  <CardTitle className="text-green-900">Dados do Pedido</CardTitle>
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
                      <p className="text-gray-600">Status</p>
                      <p className="font-semibold">{orderData.status}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Valor Total</p>
                      <p className="font-semibold">{(orderData.totalAmount / 100).toFixed(2)} Kz</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SMS */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Enviar SMS
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Tipo de Notificação</Label>
                  <Select value={notificationType} onValueChange={(value) => setNotificationType(value as keyof typeof SMS_TEMPLATES)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="order_status">Estado do Pedido</SelectItem>
                      <SelectItem value="payment">Pagamento</SelectItem>
                      <SelectItem value="tracking">Rastreio</SelectItem>
                      <SelectItem value="promotion">Promoção</SelectItem>
                      <SelectItem value="custom">Personalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Número de Telefone</Label>
                  <Input
                    placeholder="Ex: +244923456789"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Mensagem</Label>
                  <Textarea
                    placeholder="Escreva a mensagem..."
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                    rows={4}
                  />
                  <p className="text-xs text-gray-500 mt-1">Caracteres: {smsMessage.length}</p>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSendSms}
                    disabled={isSendingSms}
                    className="gap-2"
                  >
                    {isSendingSms ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
                    Enviar SMS
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Email */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  Enviar Email
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Endereço de Email</Label>
                  <Input
                    placeholder="Ex: cliente@email.com"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Assunto</Label>
                  <Input
                    placeholder="Assunto do email"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Corpo da Mensagem (HTML suportado)</Label>
                  <Textarea
                    placeholder="Escreva o conteúdo do email..."
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={6}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSendEmail}
                    disabled={isSendingEmail}
                    variant="outline"
                    className="gap-2"
                  >
                    {isSendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                    Enviar Email
                  </Button>
                  <Button
                    onClick={handleSendBoth}
                    disabled={isSendingSms || isSendingEmail}
                    className="gap-2"
                  >
                    Enviar Ambos (SMS + Email)
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: CAMPANHA EM MASSA */}
          <TabsContent value="bulk" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Campanha de SMS em Massa</CardTitle>
                <CardDescription>Envie mensagens para múltiplos contactos de uma só vez</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Tipo de Lista</Label>
                    <Select value={bulkContactType} onValueChange={(value) => setBulkContactType(value as "simple" | "personalized")}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="simple">Apenas Números (um por linha)</SelectItem>
                        <SelectItem value="personalized">Nome e Número (Nome,Número)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Carregar Ficheiro (.txt ou .csv)</Label>
                    <div className="flex items-center gap-2">
                      <Input type="file" accept=".txt,.csv" onChange={handleFileUpload} className="cursor-pointer" />
                    </div>
                  </div>
                </div>

                {bulkContacts.length > 0 && (
                  <div className="bg-blue-50 p-4 rounded-md border border-blue-100">
                    <p className="text-blue-800 font-medium">{bulkContacts.length} contactos carregados e prontos para envio.</p>
                  </div>
                )}

                <div>
                  <Label>Template da Mensagem</Label>
                  <Textarea
                    placeholder={bulkContactType === "personalized" ? "Olá {{nome}}, sua mensagem aqui..." : "Sua mensagem aqui..."}
                    value={bulkMessageTemplate}
                    onChange={(e) => setBulkMessageTemplate(e.target.value)}
                    rows={4}
                  />
                  {bulkContactType === "personalized" && (
                    <p className="text-xs text-gray-500 mt-1">Use {"{{nome}}"} para personalizar com o nome do contacto.</p>
                  )}
                </div>

                {isSendingBulk && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progresso do envio...</span>
                      <span>{bulkProgress}%</span>
                    </div>
                    <Progress value={bulkProgress} />
                  </div>
                )}

                <Button
                  onClick={handleSendBulkSms}
                  disabled={isSendingBulk || bulkContacts.length === 0}
                  className="w-full gap-2"
                >
                  {isSendingBulk ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Iniciar Campanha em Massa
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Lista de Contactos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-[300px] overflow-y-auto border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Telefone</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bulkContacts.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={2} className="text-center text-gray-500 py-8">
                            Nenhum contacto carregado
                          </TableCell>
                        </TableRow>
                      ) : (
                        bulkContacts.map((contact, index) => (
                          <TableRow key={index}>
                            <TableCell>{contact.name || "---"}</TableCell>
                            <TableCell>{contact.phone}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: CONFIGURAÇÕES */}
          <TabsContent value="config" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  Estado do E-mail SMTP
                </CardTitle>
                <CardDescription>Diagnóstico da ligação usada pelos e-mails manuais e automáticos.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {emailStatusQuery.isLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    A verificar a ligação SMTP...
                  </div>
                ) : emailStatusQuery.data?.configured && emailStatusQuery.data.smtpReachable ? (
                  <div className="rounded-md border border-green-200 bg-green-50 p-4 text-green-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      SMTP configurado e acessível
                    </div>
                    <p className="mt-2 text-sm">Provedor: {emailStatusQuery.data.provider?.toUpperCase() || "SMTP"}</p>
                    <p className="text-sm">Servidor: {emailStatusQuery.data.host}:{emailStatusQuery.data.port} ({emailStatusQuery.data.secure ? "SSL" : "TLS"})</p>
                    <p className="text-sm">Remetente: {emailStatusQuery.data.from}</p>
                    <p className="text-sm">Destino administrativo: {emailStatusQuery.data.adminEmail}</p>
                    {emailStatusQuery.data.notice && <p className="mt-2 text-xs text-amber-800">Aviso: {emailStatusQuery.data.notice}</p>}
                  </div>
                ) : (
                  <div className="rounded-md border border-red-200 bg-red-50 p-4 text-red-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <XCircle className="w-5 h-5 text-red-600" />
                      E-mail SMTP indisponível
                    </div>
                    <p className="mt-2 text-sm">{emailStatusQuery.data?.diagnosis || emailStatusQuery.data?.issue || "O servidor SMTP não aceitou a ligação."}</p>
                    {emailStatusQuery.data?.smtpCode && <p className="mt-1 text-xs font-mono">Código: {emailStatusQuery.data.smtpCode}</p>}
                    <p className="mt-2 text-sm">No Zoho Mail, confirme EMAIL_PROVIDER, EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM, EMAIL_SECURE e EMAIL_REQUIRE_TLS no ambiente de produção.</p>
                  </div>
                )}
                <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                  <Input
                    type="email"
                    value={smtpTestEmail}
                    onChange={(event) => setSmtpTestEmail(event.target.value)}
                    placeholder="E-mail para receber o teste SMTP"
                  />
                  <Button variant="outline" onClick={() => emailStatusQuery.refetch()} disabled={emailStatusQuery.isFetching}>
                    {emailStatusQuery.isFetching && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Testar ligação
                  </Button>
                  <Button onClick={handleTestEmail} disabled={isTestingEmail}>
                    {isTestingEmail && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Enviar teste real
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Configurações do Gateway SMS</CardTitle>
                <CardDescription>Configure as credenciais do TelcoSMS para envio de mensagens</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-md flex gap-3">
                  <AlertCircle className="text-amber-600 w-5 h-5 shrink-0" />
                  <div className="text-sm text-amber-800">
                    <p className="font-bold">Importante:</p>
                    <p>Para que o envio de SMS funcione, você precisa de uma conta ativa no TelcoSMS e saldo disponível.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Key (Enviar SMS)</Label>
                    <Input
                      id="api-key"
                      type="password"
                      placeholder="Chave para envio de mensagens"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground">Usada exclusivamente para o envio de SMS.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="balance-key">API Key (Checar Saldo)</Label>
                    <Input
                      id="balance-key"
                      type="password"
                      placeholder="Chave para consulta de saldo"
                      value={balanceKey}
                      onChange={(e) => setBalanceKey(e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground">Opcional. Se vazio, usará a chave de envio.</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleSaveConfig} disabled={isSavingConfig}>
                    {isSavingConfig && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Salvar Configuração
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Teste de Conectividade</CardTitle>
                <CardDescription>Envie um SMS de teste para verificar se a API Key está correta</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Número para teste (Ex: +244...)"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                  />
                  <Button variant="outline" onClick={handleTestSms} disabled={isTestingSms || !apiKey}>
                    {isTestingSms && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Enviar Teste
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Card de Saldo SMS */}
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Saldo de SMS</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleRefreshBalance}
                    disabled={isLoadingBalance}
                  >
                    {isLoadingBalance ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Atualizar"
                    )}
                  </Button>
                </CardTitle>
                <CardDescription>Visualize o saldo de SMS e créditos disponíveis na sua conta TelcoSMS</CardDescription>
              </CardHeader>
              <CardContent>
                {smsBalance ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-white rounded-lg border border-blue-200">
                        <p className="text-sm text-gray-600">SMS Disponíveis</p>
                        <p className="text-2xl font-bold text-blue-600">{smsBalance.mensagem.sms_disponiveis}</p>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-blue-200">
                        <p className="text-sm text-gray-600">SMS Enviados</p>
                        <p className="text-2xl font-bold text-gray-700">{smsBalance.mensagem.sms_enviadas}</p>
                      </div>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-blue-200">
                      <p className="text-sm text-gray-600">Titular da Conta</p>
                      <p className="font-semibold text-gray-900">{smsBalance.mensagem.nome}</p>
                      <p className="text-sm text-gray-500">{smsBalance.mensagem.email}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>Configure a API Key para visualizar o saldo</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
