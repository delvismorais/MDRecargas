import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Loader2, Search, Printer, Mail, MessageSquare, Eye, Download } from "lucide-react";
import { formatPrice } from "@/const";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminInvoices() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("completed");
  const [customMessage, setCustomMessage] = useState("");
  const [previewData, setPreviewData] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const generateInvoiceMutation = trpc.admin.orders.generateInvoice.useMutation();
  const sendEmailMutation = trpc.admin.orders.sendInvoiceEmail.useMutation();

  // Helper function to load image as base64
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

  const handleSearchOrder = async () => {
    if (!orderNumber) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }

    setIsSearching(true);
    try {
      const data = await generateInvoiceMutation.mutateAsync({ orderNumber });
      setPreviewData(data);
      setCustomMessage(`Olá ${data.order.customerName}! Aqui está a fatura do seu pedido *${data.order.orderNumber}* na Morásio Digital.\n\nObrigado pela preferência!`);
      toast.success("Pedido carregado com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Pedido não encontrado.");
      setPreviewData(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!previewData) return;
    setIsGenerating(true);
    try {
      const { order, company } = previewData;
      const doc = new jsPDF();
      const primaryColor = [37, 99, 235];

      // Header Background
      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 45, "F");
      
      try {
        const logoBase64 = await loadImage(company.logo);
        doc.addImage(logoBase64, "PNG", 20, 10, 25, 25);
      } catch (e) {
        doc.setFontSize(22);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(company.name, 20, 25);
      }

      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text(company.name, 50, 15);
      doc.text(`NIF: ${company.nif}`, 50, 20);
      doc.text(company.email, 50, 25);
      doc.text(company.phone, 50, 30);
      doc.text(company.address, 50, 35);

      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.text(`Nº ${order.orderNumber}`, 150, 32);

      // Client Data
      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("DADOS DO CLIENTE", 20, 60);
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${order.customerName}`, 20, 67);
      doc.text(`Telefone: ${order.customerPhone}`, 20, 72);
      if (order.customerEmail) doc.text(`Email: ${order.customerEmail}`, 20, 77);

      doc.setFont("helvetica", "bold");
      doc.text("DETALHES DA FATURA", 130, 60);
      doc.setFont("helvetica", "normal");
      doc.text(`Data: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 130, 67);
      doc.text(`Estado: ${orderStatus.toUpperCase()}`, 130, 72);

      const tableData = order.items.map((item: any) => [
        "", 
        `${item.productName}\n${item.gameName}`,
        item.playerId,
        item.quantity,
        formatPrice(item.productPrice),
        formatPrice(item.productPrice * item.quantity)
      ]);

      autoTable(doc, {
        startY: 90,
        head: [["", "Produto", "ID Jogador", "Qtd", "Preço Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
        columnStyles: { 0: { cellWidth: 20 } },
      });

      const table = (doc as any).lastAutoTable;
      for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];
        if (item.productImage) {
          try {
            const imgData = await loadImage(item.productImage);
            const cell = table.body[i].cells[0];
            doc.addImage(imgData, "PNG", cell.x + 2, cell.y + 2, 16, 16);
          } catch (e) {}
        }
      }

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("TOTAL:", 130, table.finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, table.finalY + 15, { align: "right" });

      doc.save(`Fatura_${order.orderNumber}.pdf`);
      toast.success("Fatura baixada!");
    } catch (error) {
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
    toast.success("WhatsApp aberto!");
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
    } catch (error) {
      toast.error("Erro ao enviar e-mail.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Gerador de Faturas</h1>
            <p className="text-muted-foreground mt-2">Personalize, visualize e envie faturas profissionais</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Painel de Controle */}
          <div className="lg:col-span-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Buscar Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Número do Pedido</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Ex: MD123..." 
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                    />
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
                          <SelectItem value="pending">Pendente</SelectItem>
                          <SelectItem value="cancelled">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Personalizar Mensagem (WhatsApp)</Label>
                      <Textarea 
                        rows={4} 
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        placeholder="Escreva a mensagem personalizada..."
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 pt-4">
                      <Button onClick={handleDownloadPDF} disabled={isGenerating} className="bg-blue-600 hover:bg-blue-700">
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        Baixar Fatura PDF
                      </Button>
                      <Button onClick={handleSendWhatsApp} variant="outline" className="border-green-600 text-green-600 hover:bg-green-50">
                        <MessageSquare className="mr-2 h-4 w-4" />
                        Enviar WhatsApp
                      </Button>
                      <Button onClick={handleSendEmail} disabled={isSendingEmail} variant="outline">
                        {isSendingEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                        Enviar por E-mail
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Pré-visualização */}
          <div className="lg:col-span-8">
            <Card className="min-h-[600px] flex flex-col">
              <CardHeader className="border-b bg-slate-50/50">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Eye className="h-5 w-5 text-blue-600" />
                  Pré-visualização da Fatura
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-0 flex items-center justify-center">
                {!previewData ? (
                  <div className="text-center p-12">
                    <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText className="h-8 w-8 text-slate-400" />
                    </div>
                    <h3 className="text-slate-500 font-medium">Nenhum pedido carregado</h3>
                    <p className="text-slate-400 text-sm mt-1">Busque um pedido para ver a prévia aqui</p>
                  </div>
                ) : (
                  <div className="w-full max-w-2xl mx-auto p-8 bg-white shadow-lg my-8 border rounded-sm">
                    {/* Invoice Preview Content */}
                    <div className="flex justify-between items-start mb-8">
                      <div className="flex gap-4 items-center">
                        <img src={previewData.company.logo} alt="Logo" className="h-12 w-12 object-contain" />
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
                        <h4 className="font-bold text-slate-700 mb-2 border-b pb-1">CLIENTE</h4>
                        <p><strong>Nome:</strong> {previewData.order.customerName}</p>
                        <p><strong>Tel:</strong> {previewData.order.customerPhone}</p>
                        {previewData.order.customerEmail && <p><strong>Email:</strong> {previewData.order.customerEmail}</p>}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-700 mb-2 border-b pb-1">DETALHES</h4>
                        <p><strong>Data:</strong> {new Date(previewData.order.createdAt).toLocaleDateString("pt-AO")}</p>
                        <p><strong>Estado:</strong> <span className="uppercase text-blue-600 font-bold">{orderStatus}</span></p>
                        <p><strong>Pagamento:</strong> <span className="uppercase">{previewData.order.paymentMethod}</span></p>
                      </div>
                    </div>

                    <table className="w-full text-sm mb-8">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700">
                          <th className="p-2 text-left">Item</th>
                          <th className="p-2 text-left">ID Jogador</th>
                          <th className="p-2 text-center">Qtd</th>
                          <th className="p-2 text-right">Preço</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.order.items.map((item: any, idx: number) => (
                          <tr key={idx} className="border-b">
                            <td className="p-2 flex items-center gap-2">
                              {item.productImage && <img src={item.productImage} className="h-8 w-8 rounded object-cover" />}
                              <div>
                                <p className="font-medium">{item.productName}</p>
                                <p className="text-xs text-slate-500">{item.gameName}</p>
                              </div>
                            </td>
                            <td className="p-2">{item.playerId}</td>
                            <td className="p-2 text-center">{item.quantity}</td>
                            <td className="p-2 text-right">{formatPrice(item.productPrice * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex justify-end">
                      <div className="w-48 space-y-2">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal:</span>
                          <span>{formatPrice(previewData.order.totalAmount)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold text-blue-600 border-t pt-2">
                          <span>TOTAL:</span>
                          <span>{formatPrice(previewData.order.totalAmount)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-12 pt-8 border-t text-center text-[10px] text-slate-400 italic">
                      Este é um documento de pré-visualização. Gere o PDF oficial para validade legal.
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
