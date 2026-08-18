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
import { Mail, Loader2, Search, Eye, Copy, Send, Save, RefreshCw } from "lucide-react";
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
  const templatesQuery = trpc.admin.notifications.listEmailTemplates.useQuery();
  const upsertTemplateMutation = trpc.admin.notifications.upsertEmailTemplate.useMutation();
  const recoveryMutation = trpc.admin.notifications.runPendingRecovery.useMutation();
  const campaignTemplatesQuery = trpc.marketing.listCampaignTemplates.useQuery();
  const affiliatesQuery = trpc.admin.notifications.listAffiliates.useQuery();
  const generateAffiliateDraftMutation = trpc.admin.notifications.generateAffiliateEmailDraft.useMutation();
  const sendAffiliateCampaignMutation = trpc.admin.notifications.sendAffiliateEmailCampaign.useMutation();
  const previewAffiliateMutation = trpc.admin.notifications.previewAffiliateEmail.useMutation();
  const utils = trpc.useUtils();
  const [templateSlug, setTemplateSlug] = useState("");
  const [templateDraft, setTemplateDraft] = useState({ name: "", audience: "affiliate", subjectTemplate: "", introTemplate: "", messageTemplate: "", ctaLabel: "", isActive: 1 });
  const [affiliateSelectedIds, setAffiliateSelectedIds] = useState<number[]>([]);
  const [affiliateObjective, setAffiliateObjective] = useState("");
  const [affiliateOffer, setAffiliateOffer] = useState("");
  const [affiliatePresetId, setAffiliatePresetId] = useState("");
  const [affiliateDraft, setAffiliateDraft] = useState({ subject: "", preheader: "", body: "", ctaLabel: "Abrir área de afiliado", heroImageUrl: "", secondaryImageUrl: "", generatedHtml: "" });
  const [affiliatePreviewHtml, setAffiliatePreviewHtml] = useState("");
  const [affiliatePreviewOpen, setAffiliatePreviewOpen] = useState(false);

  useEffect(() => {
    const template = templatesQuery.data?.find((item) => item.slug === templateSlug) || templatesQuery.data?.[0];
    if (!template) return;
    if (!templateSlug) setTemplateSlug(template.slug);
    setTemplateDraft({ name: template.name, audience: template.audience, subjectTemplate: template.subjectTemplate, introTemplate: template.introTemplate, messageTemplate: template.messageTemplate, ctaLabel: template.ctaLabel, isActive: template.isActive });
  }, [templatesQuery.data, templateSlug]);

  const handleSaveTemplate = async () => {
    if (!templateSlug) return;
    try {
      await upsertTemplateMutation.mutateAsync({ slug: templateSlug, ...templateDraft, audience: templateDraft.audience as "customer" | "affiliate" | "recovery" });
      await templatesQuery.refetch();
      toast.success("Modelo de e-mail guardado.");
    } catch (error: any) {
      toast.error(error.message || "Não foi possível guardar o modelo.");
    }
  };

  const applyAffiliatePreset = (presetId: string) => {
    setAffiliatePresetId(presetId);
    const preset = campaignTemplatesQuery.data?.find((item) => item.id === presetId && item.audience === "affiliate");
    if (!preset) return;
    setAffiliateDraft({ subject: preset.subject, preheader: preset.preheader, body: preset.body, ctaLabel: preset.ctaLabel, heroImageUrl: preset.heroImageUrl, secondaryImageUrl: preset.secondaryImageUrl, generatedHtml: "" });
  };

  const handleGenerateAffiliateDraft = async () => {
    if (!affiliateObjective.trim()) {
      toast.error("Descreva o objetivo da mensagem para os afiliados.");
      return;
    }
    try {
      const draft = await generateAffiliateDraftMutation.mutateAsync({ objective: affiliateObjective, offer: affiliateOffer || undefined });
      setAffiliateDraft((current) => ({ ...current, ...draft }));
      toast.success("Mensagem de afiliados gerada.");
    } catch (error: any) {
      toast.error(error.message || "Não foi possível gerar a mensagem.");
    }
  };

  const handlePreviewAffiliateCampaign = async () => {
    if (!affiliateDraft.subject.trim() || !affiliateDraft.body.trim()) {
      toast.error("Preencha o assunto e a mensagem antes de visualizar.");
      return;
    }
    try {
      const result = await previewAffiliateMutation.mutateAsync({ affiliateId: affiliateSelectedIds[0], ...affiliateDraft });
      setAffiliatePreviewHtml(result.html);
      setAffiliatePreviewOpen(true);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível gerar a pré-visualização.");
    }
  };

  const handleSendAffiliateCampaign = async () => {
    if (!affiliateSelectedIds.length || !affiliateDraft.subject.trim() || !affiliateDraft.body.trim()) {
      toast.error("Selecione pelo menos um afiliado e preencha assunto e mensagem.");
      return;
    }
    try {
      const result = await sendAffiliateCampaignMutation.mutateAsync({ affiliateIds: affiliateSelectedIds, ...affiliateDraft });
      toast.success(`${result.sent} e-mail(s) enviado(s) para afiliados.`);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível enviar a campanha.");
    }
  };

  const handleRunRecovery = async () => {
    try {
      const result = await recoveryMutation.mutateAsync({ limit: 30 });
      toast.success(`${result.sent} e-mail(s) de recuperação enviado(s).`);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível executar a recuperação.");
    }
  };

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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="generator">Gerador de Email</TabsTrigger>
            <TabsTrigger value="preview">Pré-visualização</TabsTrigger>
            <TabsTrigger value="models">Modelos e recuperação</TabsTrigger>
            <TabsTrigger value="affiliate">E-mail para afiliados</TabsTrigger>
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

          <TabsContent value="affiliate" className="space-y-6">
            <Card>
              <CardHeader><CardTitle>E-mail manual para afiliados</CardTitle><CardDescription>Selecione afiliados com e-mail, descreva o objetivo e use a IA para criar uma mensagem. Você pode editar tudo antes de enviar.</CardDescription></CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div><Label>Objetivo da mensagem</Label><textarea value={affiliateObjective} onChange={(event) => setAffiliateObjective(event.target.value)} rows={3} placeholder="Ex.: anunciar uma nova campanha de Free Fire aos afiliados" className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
                  <div><Label>Oferta ou factos confirmados</Label><textarea value={affiliateOffer} onChange={(event) => setAffiliateOffer(event.target.value)} rows={3} placeholder="Não inclua informações que não estejam confirmadas no site." className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end"><div className="min-w-0 flex-1"><Label>Modelo pronto</Label><Select value={affiliatePresetId} onValueChange={applyAffiliatePreset}><SelectTrigger className="mt-1"><SelectValue placeholder="Escolha um modelo visual" /></SelectTrigger><SelectContent>{(campaignTemplatesQuery.data || []).filter((item) => item.audience === "affiliate").map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div><Button onClick={handleGenerateAffiliateDraft} disabled={generateAffiliateDraftMutation.isPending} className="gap-2">{generateAffiliateDraftMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Gerar com IA</Button></div>
                <div className="border border-black/10 bg-[#f8f6f0] p-4">
                  <div className="mb-4 flex items-center justify-between gap-3"><div><p className="font-bold">Destinatários</p><p className="text-xs text-black/55">{affiliateSelectedIds.length} selecionado(s) de {(affiliatesQuery.data || []).length} afiliado(s) com e-mail.</p></div><Button variant="outline" size="sm" onClick={() => setAffiliateSelectedIds((affiliatesQuery.data || []).map((affiliate) => affiliate.id))}>Selecionar todos</Button></div>
                  <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">{(affiliatesQuery.data || []).map((affiliate) => <label key={affiliate.id} className="flex cursor-pointer items-center gap-3 border border-black/10 bg-white px-3 py-2 text-sm"><input type="checkbox" checked={affiliateSelectedIds.includes(affiliate.id)} onChange={(event) => setAffiliateSelectedIds((current) => event.target.checked ? [...new Set([...current, affiliate.id])] : current.filter((id) => id !== affiliate.id))} /><span className="min-w-0"><strong className="block truncate">{affiliate.name}</strong><span className="block truncate text-xs text-black/55">{affiliate.email} · {affiliate.affiliateCode}</span></span></label>)}</div>
                </div>
                <div className="grid gap-4 md:grid-cols-2"><div><Label>Assunto</Label><Input value={affiliateDraft.subject} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, subject: event.target.value }))} /></div><div><Label>Texto do botão</Label><Input value={affiliateDraft.ctaLabel} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, ctaLabel: event.target.value }))} /></div><div className="md:col-span-2"><Label>Preheader</Label><Input value={affiliateDraft.preheader} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, preheader: event.target.value }))} /></div><div className="md:col-span-2"><Label>Mensagem</Label><textarea value={affiliateDraft.body} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, body: event.target.value }))} rows={9} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div><div><Label>Imagem principal</Label><Input value={affiliateDraft.heroImageUrl} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, heroImageUrl: event.target.value }))} placeholder="/games/free-fire.jpg" /></div><div><Label>Imagem secundária</Label><Input value={affiliateDraft.secondaryImageUrl} onChange={(event) => setAffiliateDraft((draft) => ({ ...draft, secondaryImageUrl: event.target.value }))} placeholder="/images/md-cta-games.jpg" /></div></div>
                <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={handlePreviewAffiliateCampaign} disabled={previewAffiliateMutation.isPending} className="gap-2">{previewAffiliateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} Pré-visualizar e-mail</Button><Button onClick={handleSendAffiliateCampaign} disabled={sendAffiliateCampaignMutation.isPending || !affiliateSelectedIds.length} className="gap-2">{sendAffiliateCampaignMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Enviar para afiliados selecionados</Button></div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="models" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Modelos de e-mail</CardTitle>
                <CardDescription>Edite os modelos dos afiliados e da recuperação. Use placeholders como <code>{"{{nome}}"}</code>, <code>{"{{pedido}}"}</code>, <code>{"{{valor}}"}</code>, <code>{"{{comissao}}"}</code>, <code>{"{{codigo}}"}</code> e <code>{"{{produto}}"}</code>.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Select value={templateSlug} onValueChange={setTemplateSlug}>
                    <SelectTrigger className="sm:max-w-sm"><SelectValue placeholder="Escolha um modelo" /></SelectTrigger>
                    <SelectContent>{(templatesQuery.data || []).map((template) => <SelectItem key={template.slug} value={template.slug}>{template.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button variant="outline" onClick={() => templatesQuery.refetch()} disabled={templatesQuery.isFetching} className="gap-2"><RefreshCw className={templatesQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Atualizar</Button>
                </div>
                {templateSlug && <div className="grid gap-4 md:grid-cols-2">
                  <div><Label>Nome do modelo</Label><Input value={templateDraft.name} onChange={(e) => setTemplateDraft((draft) => ({ ...draft, name: e.target.value }))} /></div>
                  <div><Label>Assunto</Label><Input value={templateDraft.subjectTemplate} onChange={(e) => setTemplateDraft((draft) => ({ ...draft, subjectTemplate: e.target.value }))} /></div>
                  <div className="md:col-span-2"><Label>Introdução</Label><textarea value={templateDraft.introTemplate} onChange={(e) => setTemplateDraft((draft) => ({ ...draft, introTemplate: e.target.value }))} rows={3} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
                  <div className="md:col-span-2"><Label>Mensagem</Label><textarea value={templateDraft.messageTemplate} onChange={(e) => setTemplateDraft((draft) => ({ ...draft, messageTemplate: e.target.value }))} rows={4} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
                  <div><Label>Texto do botão</Label><Input value={templateDraft.ctaLabel} onChange={(e) => setTemplateDraft((draft) => ({ ...draft, ctaLabel: e.target.value }))} /></div>
                  <div className="flex items-end"><Button onClick={handleSaveTemplate} disabled={upsertTemplateMutation.isPending} className="gap-2"><Save className="h-4 w-4" /> Guardar modelo</Button></div>
                </div>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recuperação de vendas</CardTitle><CardDescription>Envia uma mensagem para pedidos pendentes com mais de duas horas. Cada pedido recebe no máximo uma mensagem por dia.</CardDescription></CardHeader>
              <CardContent><Button onClick={handleRunRecovery} disabled={recoveryMutation.isPending} className="gap-2"><RefreshCw className={recoveryMutation.isPending ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Executar recuperação agora</Button></CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        <Dialog open={affiliatePreviewOpen} onOpenChange={setAffiliatePreviewOpen}><DialogContent className="max-w-5xl p-0"><DialogHeader className="border-b border-black/10 px-5 py-4"><DialogTitle>Pré-visualização do e-mail de afiliado</DialogTitle><DialogDescription>O HTML abaixo é renderizado com o código do afiliado selecionado.</DialogDescription></DialogHeader><div className="bg-[#e8e6df] p-3 sm:p-6"><iframe title="Pré-visualização do e-mail de afiliado" srcDoc={affiliatePreviewHtml} sandbox="" className="h-[70vh] min-h-[520px] w-full border border-black/15 bg-white shadow-lg" /></div><DialogFooter className="border-t border-black/10 px-5 py-4"><Button variant="outline" onClick={() => setAffiliatePreviewOpen(false)}>Fechar preview</Button></DialogFooter></DialogContent></Dialog>
      </div>
    </AdminLayout>
  );
}
