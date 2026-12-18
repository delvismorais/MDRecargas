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
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";

/**
 * Normaliza texto para ser compatível com a fonte Helvetica do jsPDF.
 * Remove acentos e caracteres especiais que causam corrompimento no PDF.
 */
function safeText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove diacríticos
    .replace(/[\u2014\u2013]/g, "-") // Em dash / en dash -> hífen
    .replace(/[\u2018\u2019]/g, "'") // Aspas curvas simples
    .replace(/[\u201C\u201D]/g, '"') // Aspas curvas duplas
    .replace(/[^\x00-\x7F]/g, "?"); // Qualquer outro char não-ASCII
}

/**
 * Separa o productName em produto base e variante.
 * Ex: "JOGOS PS4/PS5 \u2014 Battlefield 6" -> { base: "JOGOS PS4/PS5", variant: "Battlefield 6" }
 */
function splitProductName(productName: string): { base: string; variant: string | null } {
  const dashIdx = productName.indexOf(" \u2014 ");
  if (dashIdx !== -1) {
    return {
      base: productName.substring(0, dashIdx).trim(),
      variant: productName.substring(dashIdx + 3).trim(),
    };
  }
  const hyphenIdx = productName.indexOf(" - ");
  if (hyphenIdx !== -1) {
    return {
      base: productName.substring(0, hyphenIdx).trim(),
      variant: productName.substring(hyphenIdx + 3).trim(),
    };
  }
  return { base: productName, variant: null };
}

/**
 * Função auxiliar para converter imagem para JPEG com qualidade reduzida
 * Reduz significativamente o tamanho do arquivo PDF
 */
const compressImage = (base64: string, quality: number = 0.7): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } else {
        resolve(base64);
      }
    };
    img.src = base64;
  });
};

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

  const loadImage = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } else {
          reject(new Error("Could not get canvas context"));
        }
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  };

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
      // Otimizações: usar formato A4, compressão de imagem e redução de qualidade
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true // Ativa compressão de conteúdo
      });

      const primaryColor: [number, number, number] = [245, 183, 33];
      const inkColor: [number, number, number] = [23, 23, 23];
      const mutedColor: [number, number, number] = [111, 108, 101];

      doc.setFillColor(...inkColor);
      doc.rect(0, 0, 210, 52, "F");

      const logoToUse = companyLogo || company.logo;

      if (logoToUse) {
        try {
          let logoBase64 = await loadImage(logoToUse);
          // Comprimir logo para JPEG com qualidade reduzida
          logoBase64 = await compressImage(logoBase64, 0.6);
          doc.addImage(logoBase64, "JPEG", 20, 12, 25, 25, undefined, "FAST");
        } catch {
          doc.setFontSize(22);
          doc.setTextColor(...primaryColor);
          doc.text(company.name, 20, 25);
        }
      }

      doc.setFontSize(10);
      doc.setTextColor(238, 235, 228);
      doc.text(safeText(company.name), 50, 15);
      doc.text(`NIF: ${safeText(company.nif)}`, 50, 20);
      doc.text(safeText(company.email), 50, 25);
      doc.text(safeText(company.phone), 50, 30);
      doc.text(safeText(company.address), 50, 35);
      doc.text("Site: https://recargas.morasio.online", 50, 40);

      doc.setFontSize(20);
      doc.setTextColor(...primaryColor);
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.text(`N.º ${order.orderNumber}`, 150, 32);
      doc.setFontSize(8);
      doc.setTextColor(214, 210, 200);
      doc.text(`Emitida em ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 150, 39);

      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("DADOS DO CLIENTE", 20, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${safeText(order.customerName)}`, 20, 72);
      doc.text(`Telefone: ${safeText(order.customerPhone)}`, 20, 77);

      if (order.customerEmail) {
        doc.text(`Email: ${safeText(order.customerEmail)}`, 20, 82);
      }

      doc.setFont("helvetica", "bold");
      doc.text("DETALHES DA FATURA", 130, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Data: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 130, 72);

      const estadoTraduzido = STATUS_MAP[orderStatus] || orderStatus;
      doc.text(`Estado: ${safeText(estadoTraduzido).toUpperCase()}`, 130, 77);
      doc.text(`Pagamento: ${safeText(order.paymentMethod || "Não informado").toUpperCase()}`, 130, 82);
      if (order.paymentReference) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...primaryColor);
        doc.text(`Referência: ${safeText(order.paymentReference)}`, 130, 87);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(31, 41, 55);
      }

      // Tabela de itens - separar produto base de variante para exibicao limpa
      const firstItem = order.items[0] as any;
      const idLabel = getItemIdLabel(firstItem?.productSubtype, firstItem?.categoryType);

      const tableData = order.items.map((item: any) => {
        const { base, variant } = splitProductName(item.productName || "");
        const productCell = variant
          ? `${safeText(base)}\n  > ${safeText(variant)}`
          : safeText(base);
        return [
          "",
          productCell,
          safeText(getItemIdValue(item)),
          item.quantity,
          formatPrice(item.productPrice),
          formatPrice(item.productPrice * item.quantity)
        ];
      });

      autoTable(doc, {
        startY: 95,
        head: [["", "Produto / Variedade", safeText(idLabel), "Qtd", "Preco Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontSize: 9 },
        columnStyles: {
          0: { cellWidth: 18 },
          1: { cellWidth: 70 },
          2: { cellWidth: 35 },
          3: { cellWidth: 12, halign: "center" },
          4: { cellWidth: 28, halign: "right" },
          5: { cellWidth: 28, halign: "right" },
        },
        bodyStyles: { minCellHeight: 22, valign: "middle", fontSize: 9, overflow: "linebreak" },
        styles: { font: "helvetica", cellPadding: 3 },
      });

      const table = (doc as any).lastAutoTable;

      for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];

        if (item.productImage) {
          try {
            let imgData = await loadImage(item.productImage);
            // Comprimir imagem para JPEG com qualidade reduzida
            imgData = await compressImage(imgData, 0.5);
            const cell = table.body[i].cells[0];

            const imgSize = 16;
            const imgX = cell.x + 2;
            const imgY = cell.y + (cell.height - imgSize) / 2;

            doc.addImage(imgData, "JPEG", imgX, imgY, imgSize, imgSize, undefined, "FAST");
          } catch {}
        }
      }

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...primaryColor);
      doc.text("TOTAL:", 130, table.finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, table.finalY + 15, { align: "right" });

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...mutedColor);
      doc.text("Consulte o estado do seu pedido em:", 20, table.finalY + 30);

      doc.setTextColor(...primaryColor);
      doc.text(`https://recargas.morasio.online/acompanhar-pedido?orderNumber=${order.orderNumber}`, 20, table.finalY + 36);

      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text("MD Recargas · Resumo comercial do pedido · Suporte: recargas@morasio.online", pageWidth / 2, pageHeight - 10, { align: "center" });

      doc.save(`Fatura_${order.orderNumber}.pdf`);

      toast.success("Fatura baixada!");
    } catch {
      toast.error("Erro ao gerar PDF.");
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

                  <div className="w-full max-w-2xl mx-auto p-8 bg-white shadow-lg my-8 border rounded-sm">

                    <div className="flex justify-between items-start mb-8">

                      <div className="flex gap-4 items-center">

                        {companyLogo || previewData.company.logo ? (
                          <img src={companyLogo || previewData.company.logo} className="h-12 w-12 object-contain" />
                        ) : (
                          <div className="h-12 w-12 bg-slate-100 rounded flex items-center justify-center text-[10px] text-slate-400">SEM LOGO</div>
                        )}

                        <div>
                          <h2 className="font-bold text-xl text-blue-600">{previewData.company.name}</h2>
                          <p className="text-xs text-slate-500">NIF: {previewData.company.nif}</p>
                        </div>

                      </div>

                      <div className="text-right">
                        <h1 className="text-2xl font-bold text-slate-800">FATURA</h1>
                        <p className="text-sm text-slate-500">Nº {previewData.order.orderNumber}</p>
                      </div>

                    </div>

                    <div className="grid grid-cols-2 gap-8 mb-8 text-sm">

                      <div>
                        <h4 className="font-bold text-slate-700 mb-2 border-b pb-1 uppercase">Cliente</h4>
                        <p><strong>Nome:</strong> {previewData.order.customerName}</p>
                        <p><strong>Tel:</strong> {previewData.order.customerPhone}</p>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-700 mb-2 border-b pb-1 uppercase">Detalhes</h4>
                        <p><strong>Data:</strong> {new Date(previewData.order.createdAt).toLocaleDateString("pt-AO")}</p>
                        <p><strong>Estado:</strong> <span className="uppercase text-blue-600 font-bold">{STATUS_MAP[orderStatus]}</span></p>
                      </div>

                    </div>

                    <table className="w-full text-sm mb-8">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700">
                          <th className="p-2 text-left">Item</th>
                          <th className="p-2 text-center">Qtd</th>
                          <th className="p-2 text-right">Preço</th>
                          <th className="p-2 text-center w-10"></th>
                        </tr>
                      </thead>

                      <tbody>
                        {previewData.order.items.map((item: any, idx: number) => (
                          <tr key={idx} className="border-b group">
                            <td className="p-2 flex items-center gap-2">
                              {item.productImage && <img src={item.productImage} className="h-8 w-8 rounded object-cover" />}
                              <div>
                                <p className="font-medium">{item.productName}</p>
                                <p className="text-xs text-slate-500">{item.gameName}</p>
                                {item.playerId && (
                                  <p className="text-xs text-slate-400">
                                    <span className="font-medium">{getItemIdLabel(item.productSubtype, item.categoryType)}:</span> {getItemIdValue(item)}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="p-2 text-center">{item.quantity}</td>
                            <td className="p-2 text-right">{formatPrice(item.productPrice * item.quantity)}</td>
                            <td className="p-2 text-center">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => handleRemoveItem(idx)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex justify-end">
                      <div className="w-48">
                        <div className="flex justify-between text-lg font-bold text-blue-600 border-t pt-2">
                          <span>TOTAL:</span>
                          <span>{formatPrice(previewData.order.totalAmount)}</span>
                        </div>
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
