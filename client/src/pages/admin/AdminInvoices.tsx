import { useState } from "react";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Loader2, Search, Printer, Mail, MessageSquare } from "lucide-react";
import { formatPrice } from "@/const";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminInvoices() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("completed");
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

  const handleGenerateInvoice = async (action: "download" | "whatsapp" | "email") => {
    if (!orderNumber) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }

    if (action === "download") setIsGenerating(true);
    if (action === "email") setIsSendingEmail(true);

    try {
      const data = await generateInvoiceMutation.mutateAsync({ orderNumber });
      const { order, company } = data;

      if (action === "whatsapp") {
        const message = `Olá ${order.customerName}! Aqui está a fatura do seu pedido *${order.orderNumber}* na Morásio Digital.\n\n*Resumo do Pedido:*\n${order.items.map((i: any) => `- ${i.productName} (x${i.quantity})`).join("\n")}\n\n*Total:* ${formatPrice(order.totalAmount)}\n*Status:* ${orderStatus.toUpperCase()}\n\nObrigado pela preferência!`;
        const whatsappUrl = `https://wa.me/${order.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, "_blank");
        toast.success("Redirecionando para o WhatsApp...");
        return;
      }

      if (action === "email") {
        if (!order.customerEmail) {
          toast.error("Este cliente não possui e-mail cadastrado.");
          return;
        }
        await sendEmailMutation.mutateAsync({ 
          orderNumber: order.orderNumber, 
          customerEmail: order.customerEmail 
        });
        toast.success("Fatura enviada por e-mail com sucesso!");
        return;
      }

      // Download PDF Logic
      const doc = new jsPDF();
      const primaryColor = [37, 99, 235]; // Blue 600

      // Header Background
      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 45, "F");
      
      // Load and Add Logo
      try {
        const logoBase64 = await loadImage(company.logo);
        doc.addImage(logoBase64, "PNG", 20, 10, 25, 25);
      } catch (e) {
        doc.setFontSize(22);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(company.name, 20, 25);
      }

      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.setFont("helvetica", "normal");
      doc.text(company.name, 50, 15);
      doc.text(`NIF: ${company.nif}`, 50, 20);
      doc.text(company.email, 50, 25);
      doc.text(company.phone, 50, 30);
      doc.text(company.address, 50, 35);

      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Nº ${order.orderNumber}`, 150, 32);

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
      doc.text(`Pagamento: ${order.paymentMethod.toUpperCase()}`, 130, 77);

      const tableData = order.items.map((item: any) => [
        "", // Placeholder for image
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
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [249, 250, 251] },
        margin: { left: 20, right: 20 },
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
          } catch (e) { console.error(e); }
        }
      }

      const finalY = table.finalY + 15;
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("TOTAL:", 130, finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, finalY + 15, { align: "right" });

      doc.save(`Fatura_${order.orderNumber}.pdf`);
      toast.success("Fatura baixada com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao processar fatura.");
    } finally {
      setIsGenerating(false);
      setIsSendingEmail(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerador de Faturas</h1>
          <p className="text-muted-foreground mt-2">
            Gere e envie faturas profissionais por E-mail ou WhatsApp
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Opções de Envio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="orderNumber">Número do Pedido</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="orderNumber"
                    placeholder="Ex: MD173824..."
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Estado na Fatura</Label>
                <Select value={orderStatus} onValueChange={setOrderStatus}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Selecione o estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="completed">Concluído / Pago</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                    <SelectItem value="cancelled">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4 space-y-3">
                <Button
                  onClick={() => handleGenerateInvoice("download")}
                  disabled={isGenerating}
                  className="w-full gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                  Baixar PDF
                </Button>

                <Button
                  onClick={() => handleGenerateInvoice("whatsapp")}
                  variant="outline"
                  className="w-full gap-2 border-green-600 text-green-600 hover:bg-green-50"
                >
                  <MessageSquare className="h-4 w-4" />
                  Enviar via WhatsApp
                </Button>

                <Button
                  onClick={() => handleGenerateInvoice("email")}
                  disabled={isSendingEmail}
                  variant="outline"
                  className="w-full gap-2 border-slate-600 text-slate-600 hover:bg-slate-50"
                >
                  {isSendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  Enviar por E-mail
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2 bg-slate-50 border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-10 w-10 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold">Multicanais de Envio</h3>
              <p className="text-muted-foreground max-w-xs mt-2">
                Agora você pode baixar a fatura ou enviá-la diretamente para o cliente via WhatsApp ou E-mail com um clique.
              </p>
              
              <div className="mt-8 flex gap-4">
                <div className="p-3 bg-white rounded-lg shadow-sm border flex items-center gap-2">
                  <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                  <span className="text-xs font-medium">WhatsApp Pronto</span>
                </div>
                <div className="p-3 bg-white rounded-lg shadow-sm border flex items-center gap-2">
                  <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                  <span className="text-xs font-medium">E-mail Integrado</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
