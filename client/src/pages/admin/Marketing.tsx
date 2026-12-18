import { useMemo, useRef, useState } from "react";
import AdminLayout from "./AdminLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Download, Search, Loader2, Users, Upload, Plus, FileText, Mail, MessageCircle, ShieldCheck, Trash2, RefreshCw, Database, Send, Sparkles, Eye, UserCheck } from "lucide-react";
import { toast } from "sonner";

type ContactFilter = "all" | "email" | "whatsapp" | "subscribed";

type ContactDraft = { name: string; email: string; phone: string };

const sourceLabels: Record<string, string> = {
  user: "Conta",
  order: "Pedido",
  comment: "Blog",
  newsletter: "Newsletter",
  manual: "Manual",
};

function csvValue(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function parseDelimitedLine(line: string, delimiter: string) {
  const result: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const character = line[i];
    if (character === '"') {
      if (quoted && line[i + 1] === '"') { current += '"'; i += 1; }
      else quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      result.push(current.trim());
      current = "";
    } else current += character;
  }
  result.push(current.trim());
  return result;
}

function inferContacts(text: string): ContactDraft[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const first = lines[0].toLowerCase();
  const delimiter = first.includes(";") ? ";" : first.includes("\t") ? "\t" : ",";
  const header = parseDelimitedLine(lines[0].toLowerCase(), delimiter);
  const hasHeader = header.some((item) => /nome|name|email|e-mail|telefone|telemovel|telefone|whatsapp|numero/.test(item));
  const indexOf = (pattern: RegExp) => header.findIndex((item) => pattern.test(item));
  const nameIndex = hasHeader ? indexOf(/nome|name/) : 0;
  const emailIndex = hasHeader ? indexOf(/e-?mail/) : 2;
  const phoneIndex = hasHeader ? indexOf(/telefone|telemovel|whatsapp|numero|phone/) : 1;
  const contacts: ContactDraft[] = [];

  for (const line of lines.slice(hasHeader ? 1 : 0)) {
    const values = parseDelimitedLine(line, delimiter);
    let name = nameIndex >= 0 ? values[nameIndex] || "" : "";
    let email = emailIndex >= 0 ? values[emailIndex] || "" : "";
    let phone = phoneIndex >= 0 ? values[phoneIndex] || "" : "";
    if (!hasHeader) {
      if (values.length === 1) {
        if (values[0].includes("@")) email = values[0];
        else if (/^\+?[\d\s()-]{7,}$/.test(values[0])) phone = values[0];
        else name = values[0];
      } else if (values.length === 2) {
        name = values[0];
        if (values[1].includes("@")) email = values[1]; else phone = values[1];
      }
    }
    if (name || email || phone) contacts.push({ name: name.trim(), email: email.trim(), phone: phone.trim() });
  }
  return contacts;
}

export default function AdminMarketing() {
  const [searchTerm, setSearchTerm] = useState("");
  const [contactFilter, setContactFilter] = useState<ContactFilter>("all");
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [manualContact, setManualContact] = useState<ContactDraft>({ name: "", email: "", phone: "" });
  const [importEmailConsent, setImportEmailConsent] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();
  const marketingQuery = trpc.marketing.getLeads.useQuery();
  const importMutation = trpc.marketing.importContacts.useMutation();
  const deleteMutation = trpc.marketing.deleteContact.useMutation();
  const setEmailPermissionMutation = trpc.marketing.setEmailPermission.useMutation();
  const authorizeAllMutation = trpc.marketing.authorizeAllEmails.useMutation();
  const previewCampaignMutation = trpc.marketing.previewCampaign.useMutation();
  const generateDraftMutation = trpc.marketing.generateDraft.useMutation();
  const sendCampaignMutation = trpc.marketing.sendCampaign.useMutation();
  const campaignTemplatesQuery = trpc.marketing.listCampaignTemplates.useQuery();
  const contacts = marketingQuery.data || [];
  const [campaignObjective, setCampaignObjective] = useState("");
  const [campaignOffer, setCampaignOffer] = useState("");
  const [campaignPresetId, setCampaignPresetId] = useState("");
  const [campaignDraft, setCampaignDraft] = useState({ subject: "", preheader: "", body: "", ctaLabel: "Visitar a loja", ctaUrl: "https://recargas.morasio.online", heroImageUrl: "", secondaryImageUrl: "", generatedHtml: "" });
  const [campaignSelectedEmails, setCampaignSelectedEmails] = useState<string[]>([]);
  const [previewHtml, setPreviewHtml] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const eligibleCampaignContacts = useMemo(() => contacts.filter((item) => item.email && item.emailMarketingPermission === "subscribed"), [contacts]);

  const applyCampaignPreset = (presetId: string) => {
    setCampaignPresetId(presetId);
    const preset = campaignTemplatesQuery.data?.find((item) => item.id === presetId && item.audience === "marketing");
    if (!preset) return;
    setCampaignDraft({ subject: preset.subject, preheader: preset.preheader, body: preset.body, ctaLabel: preset.ctaLabel, ctaUrl: preset.ctaUrl, heroImageUrl: preset.heroImageUrl, secondaryImageUrl: preset.secondaryImageUrl, generatedHtml: "" });
  };

  const handleGenerateCampaign = async () => {
    if (!campaignObjective.trim()) {
      toast.error("Descreva o objetivo da campanha.");
      return;
    }
    try {
      const draft = await generateDraftMutation.mutateAsync({ audience: "marketing", objective: campaignObjective, offer: campaignOffer || undefined });
      setCampaignDraft((current) => ({ ...current, ...draft }));
      toast.success("Campanha gerada com IA.");
    } catch (error: any) {
      toast.error(error.message || "Não foi possível gerar a campanha.");
    }
  };

  const handlePreviewCampaign = async () => {
    if (!campaignDraft.subject.trim() || !campaignDraft.body.trim()) {
      toast.error("Preencha o assunto e a mensagem antes de visualizar.");
      return;
    }
    try {
      const result = await previewCampaignMutation.mutateAsync(campaignDraft);
      setPreviewHtml(result.html);
      setIsPreviewOpen(true);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível gerar a pré-visualização.");
    }
  };

  const handleAuthorizeAll = async () => {
    if (!contacts.some((item) => item.email)) {
      toast.error("Não existem contactos com e-mail para autorizar.");
      return;
    }
    try {
      const result = await authorizeAllMutation.mutateAsync();
      await invalidateMarketing();
      toast.success(`${result.requested} e-mail(s) autorizado(s) para campanhas.`);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível autorizar os e-mails.");
    }
  };

  const handleSendCampaign = async () => {
    if (!campaignSelectedEmails.length || !campaignDraft.subject.trim() || !campaignDraft.body.trim()) {
      toast.error("Selecione contactos autorizados e preencha a mensagem.");
      return;
    }
    try {
      const result = await sendCampaignMutation.mutateAsync({ emails: campaignSelectedEmails, ...campaignDraft });
      toast.success(`${result.sent} campanha(s) enviada(s).`);
    } catch (error: any) {
      toast.error(error.message || "Não foi possível enviar a campanha.");
    }
  };

  const metrics = useMemo(() => ({
    total: contacts.length,
    email: contacts.filter((item) => Boolean(item.email)).length,
    whatsapp: contacts.filter((item) => Boolean(item.phone)).length,
    subscribed: contacts.filter((item) => item.emailMarketingPermission === "subscribed").length,
  }), [contacts]);

  const filteredData = useMemo(() => contacts.filter((item) => {
    const query = searchTerm.trim().toLowerCase();
    const searchMatches = !query || [item.name, item.email, item.phone, item.source.join(" ")].filter(Boolean).join(" ").toLowerCase().includes(query);
    const filterMatches = contactFilter === "all"
      || (contactFilter === "email" && Boolean(item.email))
      || (contactFilter === "whatsapp" && Boolean(item.phone))
      || (contactFilter === "subscribed" && item.emailMarketingPermission === "subscribed");
    return searchMatches && filterMatches;
  }), [contacts, contactFilter, searchTerm]);

  const invalidateMarketing = async () => {
    await utils.marketing.getLeads.invalidate();
  };

  const exportToCSV = () => {
    if (!filteredData.length) return;
    const headers = ["Nome", "E-mail", "Telefone / WhatsApp", "Fontes", "Estado de email marketing", "Estado de WhatsApp", "Registado em"];
    const rows = filteredData.map((item) => [
      csvValue(item.name),
      csvValue(item.email),
      csvValue(item.phone || ""),
      csvValue(item.source.map((source) => sourceLabels[source] || source).join(" | ")),
      csvValue(item.emailMarketingPermission === "subscribed" ? "Subscrito" : "Confirmar autorização"),
      csvValue(item.whatsappMarketingPermission === "subscribed" ? "Autorizado" : "Confirmar autorização"),
      csvValue(new Date(item.createdAt).toLocaleDateString("pt-AO")),
    ].join(","));
    const blob = new Blob([`\uFEFF${[headers.join(","), ...rows].join("\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `contactos_md_recargas_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`${filteredData.length} contacto(s) exportado(s).`);
  };

  const saveContacts = async (records: ContactDraft[], successMessage: string) => {
    if (!records.length) return;
    setImportLoading(true);
    try {
      const result = await importMutation.mutateAsync(records);
      await invalidateMarketing();
      toast.success(`${successMessage} ${result.inserted} novo(s), ${result.skipped} duplicado(s) ignorado(s).`);
      return result;
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível guardar os contactos.");
      return null;
    } finally {
      setImportLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const contactsToImport = inferContacts(await file.text()).map((contact) => ({
        ...contact,
        emailMarketingPermission: importEmailConsent ? "subscribed" as const : "permission_required" as const,
      }));
      if (!contactsToImport.length) {
        toast.error("Nenhum contacto válido foi encontrado. Use colunas Nome, Telefone e E-mail.");
        return;
      }
      const result = await saveContacts(contactsToImport, "Importação concluída:");
      if (result) setIsImportDialogOpen(false);
    } catch {
      toast.error("Não foi possível ler o ficheiro selecionado.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleManualSubmit = async () => {
    if (!manualContact.name && !manualContact.email && !manualContact.phone) {
      toast.error("Preencha pelo menos um dos campos de contacto.");
      return;
    }
    const result = await saveContacts([{ ...manualContact, emailMarketingPermission: manualContact.email ? (importEmailConsent ? "subscribed" : "permission_required") : undefined }], "Contacto guardado:");
    if (result) {
      setManualContact({ name: "", email: "", phone: "" });
      setIsManualDialogOpen(false);
    }
  };

  const toggleEmailPermission = async (email: string, name: string, subscribed: boolean) => {
    try {
      await setEmailPermissionMutation.mutateAsync({ email, name, permission: subscribed ? "permission_required" : "subscribed" });
      await invalidateMarketing();
      toast.success(subscribed ? "Autorização de e-mail revogada." : "E-mail autorizado para campanhas.");
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível atualizar a autorização.");
    }
  };

  const removeManualContact = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await invalidateMarketing();
      toast.success("Contacto manual removido.");
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível remover este contacto.");
    }
  };

  const filterButtons: Array<{ id: ContactFilter; label: string; value: number }> = [
    { id: "all", label: "Todos", value: metrics.total },
    { id: "email", label: "Com e-mail", value: metrics.email },
    { id: "whatsapp", label: "Com WhatsApp", value: metrics.whatsapp },
    { id: "subscribed", label: "Subscritos", value: metrics.subscribed },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 md:space-y-8">
        <section className="overflow-hidden border border-black/10 bg-[#171717] px-5 py-6 text-white shadow-[7px_7px_0_rgba(245,183,33,.32)] sm:px-7 sm:py-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#f5b721]">Base de relacionamento</p>
              <h1 className="mt-2 font-display text-4xl font-black uppercase leading-none sm:text-5xl">Contactos de marketing</h1>
              <p className="mt-3 text-sm leading-6 text-white/72">Centralize os contactos usados no site, filtre e exporte listas. Subscrições da newsletter são identificadas separadamente; pedidos e logins permanecem como contactos operacionais até existir autorização para campanha.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
                <DialogTrigger asChild><Button className="gap-2 rounded-none bg-[#f5b721] text-black hover:bg-[#ee3c2d] hover:text-white"><Plus className="h-4 w-4" />Adicionar contacto</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Adicionar contacto</DialogTitle><DialogDescription>Use para contactos obtidos com autorização. O sistema valida e evita duplicados de e-mail ou telefone.</DialogDescription></DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-2"><Label htmlFor="marketing-name">Nome</Label><Input id="marketing-name" value={manualContact.name} onChange={(event) => setManualContact({ ...manualContact, name: event.target.value })} placeholder="Nome completo" /></div>
                    <div className="space-y-2"><Label htmlFor="marketing-phone">Telefone / WhatsApp</Label><Input id="marketing-phone" value={manualContact.phone} onChange={(event) => setManualContact({ ...manualContact, phone: event.target.value })} placeholder="Ex.: +244 923 000 000" /></div>
                    <div className="space-y-2"><Label htmlFor="marketing-email">E-mail</Label><Input id="marketing-email" type="email" value={manualContact.email} onChange={(event) => setManualContact({ ...manualContact, email: event.target.value })} placeholder="cliente@exemplo.com" /></div>
                    <label className="flex items-start gap-3 border border-[#f5b721]/45 bg-[#fff8df] p-3 text-sm"><input type="checkbox" checked={importEmailConsent} onChange={(event) => setImportEmailConsent(event.target.checked)} className="mt-1" /><span><strong className="block">Autorizar para e-mail marketing</strong><span className="text-xs text-black/60">Marque somente quando o contacto tiver dado autorização válida.</span></span></label>
                  </div>
                  <DialogFooter><Button variant="ghost" onClick={() => setIsManualDialogOpen(false)}>Cancelar</Button><Button onClick={handleManualSubmit} disabled={importLoading}>{importLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Guardar contacto</Button></DialogFooter>
                </DialogContent>
              </Dialog>
              <Button variant="outline" className="gap-2 rounded-none border-white/20 bg-transparent text-white hover:border-[#f5b721] hover:bg-white hover:text-black" onClick={handleAuthorizeAll} disabled={authorizeAllMutation.isPending}><UserCheck className="h-4 w-4" />{authorizeAllMutation.isPending ? "A autorizar..." : "Autorizar todos os e-mails"}</Button>
              <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogTrigger asChild><Button variant="outline" className="gap-2 rounded-none border-white/20 bg-transparent text-white hover:border-[#f5b721] hover:bg-white hover:text-black"><Upload className="h-4 w-4" />Importar lista</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Importar contactos</DialogTitle><DialogDescription>Envie CSV ou TXT com colunas Nome, Telefone/WhatsApp e E-mail. O formato com vírgula, ponto e vírgula ou tabulação é aceito.</DialogDescription></DialogHeader>
                  <label className="mb-3 flex w-full items-start gap-3 border border-[#f5b721]/45 bg-[#fff8df] p-3 text-left text-sm"><input type="checkbox" checked={importEmailConsent} onChange={(event) => setImportEmailConsent(event.target.checked)} className="mt-1" /><span><strong className="block">Autorizar os e-mails importados</strong><span className="text-xs text-black/60">Use somente se toda a lista tiver consentimento válido.</span></span></label><div className="my-3 flex flex-col items-center border-2 border-dashed border-black/15 bg-[#f8f6f0] px-5 py-9 text-center"><FileText className="mb-3 h-10 w-10 text-[#ee3c2d]" /><p className="max-w-sm text-sm text-black/65">Linhas repetidas e contactos já existentes na lista manual são ignorados automaticamente.</p><input ref={fileInputRef} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={handleFileUpload} /><Button className="mt-5 gap-2" onClick={() => fileInputRef.current?.click()} disabled={importLoading}>{importLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Selecionar ficheiro</Button></div>
                </DialogContent>
              </Dialog>
              <Button onClick={exportToCSV} disabled={!filteredData.length} className="gap-2 rounded-none bg-white text-black hover:bg-[#f5b721]"><Download className="h-4 w-4" />Exportar CSV</Button>
            </div>
          </div>
        </section>

        <Card className="border-black/10 shadow-none">
          <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-[#ee3c2d]" />Campanha com IA</CardTitle><CardDescription>Crie uma campanha profissional, revise o texto e envie apenas para contactos com subscrição de e-mail confirmada.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2"><div><Label>Objetivo da campanha</Label><textarea value={campaignObjective} onChange={(event) => setCampaignObjective(event.target.value)} rows={3} placeholder="Ex.: divulgar novidades de Roblox para clientes subscritos" className="mt-1 w-full rounded-md border border-black/15 px-3 py-2 text-sm" /></div><div><Label>Oferta ou factos confirmados</Label><textarea value={campaignOffer} onChange={(event) => setCampaignOffer(event.target.value)} rows={3} placeholder="Descreva somente informações confirmadas." className="mt-1 w-full rounded-md border border-black/15 px-3 py-2 text-sm" /></div></div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end"><div className="min-w-0 flex-1"><Label>Modelo pronto</Label><select value={campaignPresetId} onChange={(event) => applyCampaignPreset(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-black/15 bg-white px-3 text-sm"><option value="">Escolha um modelo visual</option>{(campaignTemplatesQuery.data || []).filter((item) => item.audience === "marketing").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><Button onClick={handleGenerateCampaign} disabled={generateDraftMutation.isPending} className="gap-2">{generateDraftMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Gerar campanha com IA</Button></div>
            <div className="border border-black/10 bg-[#f8f6f0] p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">Destinatários da campanha</p><p className="text-xs text-black/55">{campaignSelectedEmails.length} selecionado(s) de {eligibleCampaignContacts.length} subscrito(s).</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setCampaignSelectedEmails(eligibleCampaignContacts.map((item) => item.email as string))}>Enviar para todos autorizados</Button><Button variant="ghost" size="sm" onClick={() => setCampaignSelectedEmails([])}>Limpar seleção</Button></div></div><div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">{eligibleCampaignContacts.map((item) => <label key={item.id} className="flex cursor-pointer items-center gap-3 border border-black/10 bg-white px-3 py-2 text-sm"><input type="checkbox" checked={campaignSelectedEmails.includes(item.email as string)} onChange={(event) => setCampaignSelectedEmails((current) => event.target.checked ? [...new Set([...current, item.email as string])] : current.filter((email) => email !== item.email))} /><span className="min-w-0 truncate">{item.name}<small className="block truncate text-black/50">{item.email}</small></span></label>)}</div></div>
            <div className="grid gap-4 md:grid-cols-2"><div><Label>Assunto</Label><Input value={campaignDraft.subject} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, subject: event.target.value }))} /></div><div><Label>Texto do botão</Label><Input value={campaignDraft.ctaLabel} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, ctaLabel: event.target.value }))} /></div><div className="md:col-span-2"><Label>Preheader</Label><Input value={campaignDraft.preheader} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, preheader: event.target.value }))} /></div><div className="md:col-span-2"><Label>Mensagem</Label><textarea value={campaignDraft.body} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, body: event.target.value }))} rows={8} className="mt-1 w-full rounded-md border border-black/15 px-3 py-2 text-sm" /></div><div><Label>Imagem principal</Label><Input value={campaignDraft.heroImageUrl} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, heroImageUrl: event.target.value }))} placeholder="/images/md-hero-recharge.jpg" /></div><div><Label>Imagem secundária</Label><Input value={campaignDraft.secondaryImageUrl} onChange={(event) => setCampaignDraft((draft) => ({ ...draft, secondaryImageUrl: event.target.value }))} placeholder="/images/md-cta-games.jpg" /></div></div>
            <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={handlePreviewCampaign} disabled={previewCampaignMutation.isPending} className="gap-2">{previewCampaignMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}Pré-visualizar e-mail</Button><Button onClick={handleSendCampaign} disabled={sendCampaignMutation.isPending || !campaignSelectedEmails.length} className="gap-2">{sendCampaignMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Enviar campanha</Button></div>
          </CardContent>
        </Card>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {filterButtons.map((item) => <button key={item.id} onClick={() => setContactFilter(item.id)} className={`border p-4 text-left transition-all ${contactFilter === item.id ? "border-[#f5b721] bg-[#171717] text-white shadow-[4px_4px_0_rgba(245,183,33,.35)]" : "border-black/10 bg-white hover:border-[#ee3c2d]"}`}><p className={`text-[10px] font-black uppercase tracking-[.14em] ${contactFilter === item.id ? "text-[#f5b721]" : "text-black/45"}`}>{item.label}</p><p className="mt-2 font-display text-4xl font-black leading-none">{item.value}</p></button>)}
        </section>

        <Card className="border-black/10 shadow-none">
          <CardHeader className="gap-4 border-b border-black/8 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div><CardTitle className="flex items-center gap-2"><Database className="h-5 w-5 text-[#ee3c2d]" />Lista consolidada</CardTitle><CardDescription className="mt-1">Contas, compras, blogues, newsletter e importações manuais em uma única vista.</CardDescription></div>
            <Button variant="outline" size="sm" className="gap-2 self-start" onClick={() => marketingQuery.refetch()} disabled={marketingQuery.isFetching}><RefreshCw className={`h-4 w-4 ${marketingQuery.isFetching ? "animate-spin" : ""}`} />Atualizar</Button>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="relative mb-4"><Search className="absolute left-3 top-3 h-4 w-4 text-black/40" /><Input className="h-10 border-black/15 pl-9" placeholder="Pesquisar nome, e-mail, telefone, WhatsApp ou origem..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
            {marketingQuery.isLoading ? <div className="flex flex-col items-center py-16 text-black/55"><Loader2 className="mb-3 h-8 w-8 animate-spin text-[#ee3c2d]" />A consolidar contactos...</div> : marketingQuery.isError ? <div className="border border-[#ee3c2d]/35 bg-red-50 px-5 py-8 text-center"><p className="font-bold">Não foi possível carregar os contactos.</p><p className="mt-1 text-sm text-black/60">Tente atualizar. As fontes que existirem no banco serão carregadas individualmente.</p><Button className="mt-4" onClick={() => marketingQuery.refetch()}>Tentar novamente</Button></div> : filteredData.length ? <div className="overflow-x-auto border border-black/10"><Table><TableHeader><TableRow className="bg-[#f8f6f0]"><TableHead>Contacto</TableHead><TableHead>Dados</TableHead><TableHead>Origem</TableHead><TableHead>Permissão</TableHead><TableHead className="text-right">Ação</TableHead></TableRow></TableHeader><TableBody>{filteredData.map((item) => <TableRow key={item.id}><TableCell><p className="font-semibold text-black">{item.name}</p><p className="mt-0.5 text-xs text-black/45">Registado em {new Date(item.createdAt).toLocaleDateString("pt-AO")}</p></TableCell><TableCell className="min-w-[220px]"><div className="space-y-1 text-sm">{item.email && <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#ee3c2d]" />{item.email}</p>}{item.phone && <p className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-[#0c8066]" />{item.phone}</p>}</div></TableCell><TableCell><div className="flex max-w-[160px] flex-wrap gap-1">{item.source.map((source: string) => <Badge key={source} variant="secondary" className="rounded-full bg-black/6 text-[10px] text-black/70">{sourceLabels[source] || source}</Badge>)}</div></TableCell><TableCell><div className="space-y-2"><p className={`flex items-center gap-1 text-xs font-semibold ${item.emailMarketingPermission === "subscribed" ? "text-[#0c8066]" : "text-[#8a5d00]"}`}><ShieldCheck className="h-3.5 w-3.5" />E-mail: {item.emailMarketingPermission === "subscribed" ? "autorizado" : "pendente"}</p>{item.email && <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => toggleEmailPermission(item.email, item.name, item.emailMarketingPermission === "subscribed")} disabled={setEmailPermissionMutation.isPending}>{item.emailMarketingPermission === "subscribed" ? "Revogar autorização" : "Autorizar e-mail"}</Button>}<p className="text-xs text-black/45">WhatsApp: confirmar autorização</p></div></TableCell><TableCell className="text-right">{item.source.length === 1 && item.source[0] === "manual" ? <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => removeManualContact(item.id)} disabled={deleteMutation.isPending}><Trash2 className="h-4 w-4" /><span className="sr-only">Remover contacto manual</span></Button> : <span className="text-xs text-black/38">Origem do site</span>}</TableCell></TableRow>)}</TableBody></Table></div> : <div className="border border-dashed border-black/15 py-14 text-center"><Users className="mx-auto mb-3 h-10 w-10 text-black/25" /><p className="font-semibold">Nenhum contacto encontrado com estes filtros.</p><p className="mt-1 text-sm text-black/50">Importe uma lista, adicione um contacto ou reveja a pesquisa.</p></div>}
          </CardContent>
        </Card>
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}><DialogContent className="max-w-5xl p-0"><DialogHeader className="border-b border-black/10 px-5 py-4"><DialogTitle>Pré-visualização do e-mail</DialogTitle><DialogDescription>Esta é a versão HTML que será enviada depois da validação do servidor.</DialogDescription></DialogHeader><div className="bg-[#e8e6df] p-3 sm:p-6"><iframe title="Pré-visualização do e-mail" srcDoc={previewHtml} sandbox="" className="h-[70vh] min-h-[520px] w-full border border-black/15 bg-white shadow-lg" /></div><DialogFooter className="border-t border-black/10 px-5 py-4"><Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Fechar preview</Button></DialogFooter></DialogContent></Dialog>
      </div>
    </AdminLayout>
  );
}
