import { useState } from "react";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Loader2, Search, Printer } from "lucide-react";
import { formatPrice } from "@/const";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminInvoices() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("completed");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateInvoiceMutation = trpc.admin.orders.generateInvoice.useMutation();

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

  const handleGenerateInvoice = async () => {
    if (!orderNumber) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }

    setIsGenerating(true);
    try {
      const data = await generateInvoiceMutation.mutateAsync({ orderNumber });
      const { order, company } = data;

      // Create PDF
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
        console.error("Logo failed to load", e);
        // Fallback to text if logo fails
        doc.setFontSize(22);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(company.name, 20, 25);
      }

      // Company Info (moved right if logo exists)
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.setFont("helvetica", "normal");
      doc.text(company.name, 50, 15);
      doc.text(`NIF: ${company.nif}`, 50, 20);
      doc.text(company.email, 50, 25);
      doc.text(company.phone, 50, 30);
      doc.text(company.address, 50, 35);

      // Invoice Title
      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Nº ${order.orderNumber}`, 150, 32);

      // Invoice Info Section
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

      // Items Table with Product Images
      const tableData = await Promise.all(order.items.map(async (item: any) => {
        let productImgBase64 = "";
        if (item.productImage) {
          try {
            productImgBase64 = await loadImage(item.productImage);
          } catch (e) {
            console.warn("Product image failed to load", item.productImage);
          }
        }
        
        return [
          "", // Placeholder for image
          `${item.productName}\n${item.gameName}`,
          item.playerId,
          item.quantity,
          formatPrice(item.productPrice),
          formatPrice(item.productPrice * item.quantity)
        ];
      }));

      autoTable(doc, {
        startY: 90,
        head: [["", "Produto", "ID Jogador", "Qtd", "Preço Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [249, 250, 251] },
        margin: { left: 20, right: 20 },
        columnStyles: {
          0: { cellWidth: 20 }, // Column for image
        },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.index === 0) {
            const item = order.items[data.row.index];
            if (item.productImage) {
              // Note: In a real scenario, we'd pre-load all images. 
              // Since autoTable is synchronous, we use the pre-loaded ones if possible.
              // For simplicity in this script, we'll assume they might be loaded or we just skip if not.
            }
          }
        }
      });

      // Secondary pass to add images to the table
      // We need to know where the cells were drawn
      const table = (doc as any).lastAutoTable;
      for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];
        if (item.productImage) {
          try {
            const imgData = await loadImage(item.productImage);
            const cell = table.body[i].cells[0];
            doc.addImage(imgData, "PNG", cell.x + 2, cell.y + 2, 16, 16);
          } catch (e) {
            console.error("Error adding product image to PDF", e);
          }
        }
      }

      // Totals
      const finalY = table.finalY + 15;
      doc.setDrawColor(229, 231, 235);
      doc.line(120, finalY - 5, 190, finalY - 5);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(107, 114, 128);
      doc.text("Subtotal:", 130, finalY + 5);
      doc.setTextColor(31, 41, 55);
      doc.text(formatPrice(order.totalAmount), 190, finalY + 5, { align: "right" });
      
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("TOTAL:", 130, finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, finalY + 15, { align: "right" });

      // Footer
      doc.setFontSize(9);
      doc.setTextColor(156, 163, 175);
      doc.setFont("helvetica", "italic");
      const footerText = "Obrigado por comprar na Morásio Digital! Este documento serve como comprovativo de compra.";
      doc.text(footerText, 105, 285, { align: "center" });

      // Save PDF
      doc.save(`Fatura_${order.orderNumber}.pdf`);
      toast.success("Fatura gerada com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao gerar fatura. Verifique o número do pedido.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerador de Faturas</h1>
          <p className="text-muted-foreground mt-2">
            Gere faturas profissionais com logotipo e imagens dos produtos
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Dados da Fatura
              </CardTitle>
              <CardDescription>
                Insira as informações do pedido
              </CardDescription>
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

              <Button
                onClick={handleGenerateInvoice}
                disabled={isGenerating}
                className="w-full gap-2 bg-blue-600 hover:bg-blue-700"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Printer className="h-4 w-4" />
                )}
                Gerar e Baixar PDF
              </Button>
            </CardContent>
          </Card>

          <Card className="md:col-span-2 bg-slate-50 border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-10 w-10 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold">Fatura Visual com Imagens</h3>
              <p className="text-muted-foreground max-w-xs mt-2">
                A fatura gerada agora inclui o logotipo da empresa no topo e a imagem de cada produto na tabela.
              </p>
              
              <div className="mt-8 w-full max-w-md bg-white p-6 shadow-sm border rounded-lg text-left space-y-4">
                <div className="flex justify-between items-center border-b pb-4">
                  <div className="h-10 w-10 bg-blue-100 rounded"></div>
                  <div className="text-right">
                    <div className="h-4 w-24 bg-slate-200 rounded mb-1"></div>
                    <div className="h-3 w-16 bg-slate-100 rounded"></div>
                  </div>
                </div>
                <div className="flex gap-3 items-center">
                  <div className="h-8 w-8 bg-slate-100 rounded"></div>
                  <div className="flex-1 space-y-1">
                    <div className="h-3 w-full bg-slate-100 rounded"></div>
                    <div className="h-2 w-1/2 bg-slate-50 rounded"></div>
                  </div>
                </div>
                <div className="pt-4 border-t flex justify-end">
                  <div className="h-5 w-20 bg-blue-50 rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
