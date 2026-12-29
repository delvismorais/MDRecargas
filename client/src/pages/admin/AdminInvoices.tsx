import { useState, useEffect } from "react";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Loader2, Search, Mail, MessageSquare, Eye, Download, Upload, Image as ImageIcon, Trash2 } from "lucide-react";
import { formatPrice } from "@/const";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";
import { generateInvoicePdf } from "@/lib/invoicePdf";

const STATUS_MAP: Record<string, string> = {
  completed: "Concluído",
  pending: "Pendente",
  processing: "Processado",
  cancelled: "Cancelado",
  refunded: "Reembolsado"
};

export default function AdminInvoices() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("completed");
  const [customMessage, setCustomMessage] = useState("");
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [companyLogo, setCompanyLogo] = useState<string | null>(null);

  const generateInvoiceMutation = trpc.admin.orders.generateInvoice.useMutation();
  const sendEmailMutation = trpc.admin.orders.sendInvoiceEmail.useMutation();
  const uploadImageMutation = trpc.admin.products.uploadImage.useMutation();
  const upsertSettingMutation = trpc.admin.settings.upsert.useMutation();
  const getLogoSetting = trpc.admin.settings.get.useQuery("invoice_logo");

  useEffect(() => {
    if (getLogoSetting.data) {
      setCompanyLogo(getLogoSetting.data);
    }
  }, [getLogoSetting.data]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        const { url } = await uploadImageMutation.mutateAsync({
          fileData: base64,
          fileName: file.name,
          mimeType: file.type,
        });

        await upsertSettingMutation.mutateAsync({
          key: "invoice_logo",
          value: url,
        });

        setCompanyLogo(url);
        toast.success("Logotipo da empresa atualizado!");

        if (previewData) {
          setPreviewData({
            ...previewData,
            company: { ...previewData.company, logo: url }
          });
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Erro ao fazer upload do logotipo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSearchOrder = async () => {
    if (!orderNumber) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }

    setIsSearching(true);
    try {
      const data = await generateInvoiceMutation.mutateAsync({ orderNumber });
      setPreviewData(data);
      setCustomMessage(`Olá ${data.order.customerName}! Aqui está a fatura do seu pedido *${data.order.orderNumber}* na MD Recargas.\n\nObrigado pela preferência!`);
      toast.success("Pedido carregado com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Pedido não encontrado.");
      setPreviewData(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRemoveItem = (index: number) => {
    if (!previewData) return;
    
    const newItems = [...previewData.order.items];
    const removedItem = newItems.splice(index, 1)[0];
    
    // Recalcular o total do pedido na prévia
    const newTotal = previewData.order.totalAmount - (removedItem.productPrice * removedItem.quantity);
    
    setPreviewData({
      ...previewData,
      order: {
        ...previewData.order,
        items: newItems,
        totalAmount: newTotal
      }
    });
    
    toast.success("Item removido da fatura!");
  };

  const handleDownloadPDF = async () => {
    if (!previewData) return;

    setIsGenerating(true);
    try {
      const { order, company } = previewData;

      await generateInvoicePdf({
        order,
        company: {
          ...company,
          logo: companyLogo || company.logo || "/logo.png",
        },
        status: orderStatus,
        trackingUrl: order.trackingToken
          ? `${window.location.origin}/pedido/${encodeURIComponent(order.trackingToken)}`
          : `${window.location.origin}/acompanhar-pedido`,
      });

      toast.success("Fatura baixada com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF da fatura:", error);
      toast.error("Erro ao gerar PDF. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };


  const handleSendWhatsApp = () => {
    if (!previewData) return;

    const { order } = previewData;

    const whatsappUrl = `https://wa.me/${order.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(customMessage)}`;

    window.open(whatsappUrl, "_blank");
  };

  const handleSendEmail = async () => {
    if (!previewData) return;

    const { order } = previewData;

    if (!order.customerEmail) {
      toast.error("Cliente sem e-mail.");
      return;
    }

    setIsSendingEmail(true);

    try {
      await sendEmailMutation.mutateAsync({
        orderNumber: order.orderNumber,
        customerEmail: order.customerEmail
      });

      toast.success("E-mail enviado!");
    } catch {
      toast.error("Erro ao enviar e-mail.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerador de Faturas</h1>
          <p className="text-muted-foreground mt-2">Configure sua empresa e emita faturas profissionais</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">

          <div className="lg:col-span-4 space-y-6">

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Configuração da Empresa</CardTitle>
                <CardDescription>Carregue o logotipo da sua fatura</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex flex-col items-center gap-4">

                  <div className="h-32 w-32 border-2 border-dashed rounded-lg flex items-center justify-center overflow-hidden bg-slate-50 relative group">
                    {companyLogo ? (
                      <img src={companyLogo} className="h-full w-full object-contain" />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-slate-300" />
                    )}

                    <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <Upload className="h-6 w-6 text-white" />
                      <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={isUploading} />
                    </label>
                  </div>

                  {isUploading && (
                    <p className="text-xs text-blue-600 flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Carregando logo...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gerenciar Pedido</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">

                <div className="space-y-2">
                  <Label>Número do Pedido</Label>

                  <div className="flex gap-2">
                    <Input placeholder="Ex: MD123..." value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />

                    <Button onClick={handleSearchOrder} disabled={isSearching} size="icon">
                      {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {previewData && (
                  <>

                    <div className="space-y-2">
                      <Label>Estado na Fatura</Label>

                      <Select value={orderStatus} onValueChange={setOrderStatus}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="completed">Concluído</SelectItem>
                          <SelectItem value="processing">Processado</SelectItem>
                          <SelectItem value="pending">Pendente</SelectItem>
                          <SelectItem value="cancelled">Cancelado</SelectItem>
                          <SelectItem value="refunded">Reembolsado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Mensagem WhatsApp</Label>

                      <Textarea rows={3} value={customMessage} onChange={(e) => setCustomMessage(e.target.value)} />
                    </div>

                    <div className="grid gap-2 pt-4">

                      <Button onClick={handleDownloadPDF} disabled={isGenerating} className="bg-blue-600">
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />} Baixar PDF
                      </Button>

                      <Button onClick={handleSendWhatsApp} variant="outline" className="border-green-600 text-green-600">
                        <MessageSquare className="mr-2 h-4 w-4" /> Enviar WhatsApp
                      </Button>

                      <Button onClick={handleSendEmail} disabled={isSendingEmail} variant="outline">
                        {isSendingEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />} Enviar por E-mail
                      </Button>

                    </div>
                  </>
                )}

              </CardContent>
            </Card>

          </div>

          <div className="lg:col-span-8">

            <Card className="min-h-[600px] flex flex-col">

              <CardHeader className="border-b bg-slate-50/50">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Eye className="h-5 w-5 text-blue-600" /> Pré-visualização
                </CardTitle>
              </CardHeader>

              <CardContent className="flex-1 p-0 flex items-center justify-center">

                {!previewData ? (
                  <div className="text-center p-12">
                    <FileText className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                    <p className="text-slate-400">Busque um pedido para ver a prévia</p>
                  </div>
                ) : (

                  <div className="w-full max-w-3xl mx-auto my-6 p-3 sm:p-5">
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex h-1.5">
                        <div className="w-2/3 bg-red-600" />
                        <div className="flex-1 bg-orange-400" />
                      </div>

                      <div className="bg-[#fff7f3] px-5 py-6 sm:px-7">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-20 w-44 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                              <img
                                src={companyLogo || previewData.company.logo || "/logo.png"}
                                alt="Logotipo da MD Recargas"
                                className="max-h-16 max-w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0 space-y-1 text-xs text-slate-600">
                              <h2 className="text-base font-bold text-slate-900">{previewData.company.name}</h2>
                              <p>NIF: {previewData.company.nif}</p>
                              <p>{previewData.company.email}</p>
                              <p>{previewData.company.phone}</p>
                              <p>{previewData.company.address}</p>
                              <p className="font-medium text-red-600">recargas.morasio.online</p>
                            </div>
                          </div>

                          <div className="sm:min-w-36 sm:text-right">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">Documento comercial</p>
                            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">FATURA</h1>
                            <p className="mt-1 text-sm font-semibold text-slate-700">N.º {previewData.order.orderNumber}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              Emitida em {new Date(previewData.order.createdAt).toLocaleDateString("pt-AO")}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 px-5 py-5 text-sm sm:grid-cols-2 sm:px-7">
                        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                          <h4 className="mb-3 border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wide text-red-600">
                            Dados do cliente
                          </h4>
                          <p className="mb-1"><strong>Nome:</strong> {previewData.order.customerName}</p>
                          <p className="mb-1"><strong>Telefone:</strong> {previewData.order.customerPhone}</p>
                          {previewData.order.customerEmail && (
                            <p className="break-all"><strong>Email:</strong> {previewData.order.customerEmail}</p>
                          )}
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                          <h4 className="mb-3 border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wide text-red-600">
                            Detalhes da fatura
                          </h4>
                          <p className="mb-1"><strong>Data:</strong> {new Date(previewData.order.createdAt).toLocaleDateString("pt-AO")}</p>
                          <p className="mb-1">
                            <strong>Estado:</strong>
                            <span className="ml-1 inline-flex rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                              {STATUS_MAP[orderStatus] || orderStatus}
                            </span>
                          </p>
                          <p className="mb-1"><strong>Pagamento:</strong> {previewData.order.paymentMethod || "Não informado"}</p>
                          {previewData.order.paymentReference && (
                            <p><strong>Referência:</strong> {previewData.order.paymentReference}</p>
                          )}
                        </div>
                      </div>

                      <div className="px-5 pb-5 sm:px-7">
                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full min-w-[640px] text-sm">
                            <thead className="bg-red-600 text-white">
                              <tr>
                                <th className="p-3 text-left font-semibold">Produto / Variedade</th>
                                <th className="p-3 text-left font-semibold">Identificação</th>
                                <th className="p-3 text-center font-semibold">Qtd</th>
                                <th className="p-3 text-right font-semibold">Preço Unit.</th>
                                <th className="p-3 text-right font-semibold">Total</th>
                                <th className="w-10 p-2" />
                              </tr>
                            </thead>
                            <tbody>
                              {previewData.order.items.map((item: any, idx: number) => (
                                <tr key={idx} className="border-t border-slate-100 even:bg-slate-50/70">
                                  <td className="p-3">
                                    <div className="flex items-center gap-3">
                                      {item.productImage && (
                                        <img src={item.productImage} alt="" className="h-10 w-10 shrink-0 rounded-md border border-slate-200 bg-white object-contain p-0.5" />
                                      )}
                                      <div>
                                        <p className="font-semibold text-slate-800">{item.productName}</p>
                                        <p className="text-xs text-slate-500">{item.gameName}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-3 text-xs text-slate-600">
                                    {item.playerId ? (
                                      <>
                                        <span className="font-semibold">{getItemIdLabel(item.productSubtype, item.categoryType)}:</span>
                                        <span className="ml-1 break-all">{getItemIdValue(item)}</span>
                                      </>
                                    ) : "—"}
                                  </td>
                                  <td className="p-3 text-center">{item.quantity}</td>
                                  <td className="p-3 text-right whitespace-nowrap">{formatPrice(item.productPrice)}</td>
                                  <td className="p-3 text-right font-semibold whitespace-nowrap">{formatPrice(item.productPrice * item.quantity)}</td>
                                  <td className="p-2 text-center">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-red-500"
                                      onClick={() => handleRemoveItem(idx)}
                                      aria-label="Remover item da fatura"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-5 flex justify-end">
                          <div className="flex min-w-64 items-center justify-between gap-6 rounded-lg bg-[#fff1ed] px-5 py-4">
                            <span className="text-sm font-bold uppercase tracking-wide text-slate-800">Total</span>
                            <span className="text-xl font-black text-red-600">{formatPrice(previewData.order.totalAmount)}</span>
                          </div>
                        </div>

                        <div className="mt-6 rounded-lg border border-slate-100 bg-slate-50/70 p-4 text-xs">
                          <p className="font-semibold text-slate-700">Acompanhe o estado do seu pedido:</p>
                          <a
                            href={`https://recargas.morasio.online/acompanhar-pedido?orderNumber=${previewData.order.orderNumber}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block break-all font-medium text-red-600 underline underline-offset-2"
                          >
                            recargas.morasio.online/acompanhar-pedido?orderNumber={previewData.order.orderNumber}
                          </a>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 px-5 py-4 text-center text-xs text-slate-400 sm:px-7">
                        MD Recargas · Resumo comercial do pedido · Suporte: recargas@morasio.online
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
