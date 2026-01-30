import { useState } from "react";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Download, Loader2, Search, Printer } from "lucide-react";
import { formatPrice } from "@/const";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminInvoices() {
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("completed");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateInvoiceMutation = trpc.admin.orders.generateInvoice.useMutation();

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

      // Header - Logo and Company Info
      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 40, "F");
      
      doc.setFontSize(22);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont("helvetica", "bold");
      doc.text(company.name, 20, 25);

      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.setFont("helvetica", "normal");
      doc.text(`NIF: ${company.nif}`, 20, 32);
      doc.text(`${company.email} | ${company.phone}`, 20, 37);

      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.text(`Nº ${order.orderNumber}`, 150, 32);

      // Invoice Info
      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("DADOS DO CLIENTE", 20, 55);
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${order.customerName}`, 20, 62);
      doc.text(`Telefone: ${order.customerPhone}`, 20, 67);
      if (order.customerEmail) doc.text(`Email: ${order.customerEmail}`, 20, 72);

      doc.setFont("helvetica", "bold");
      doc.text("DETALHES DA FATURA", 130, 55);
      doc.setFont("helvetica", "normal");
      doc.text(`Data: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 130, 62);
      doc.text(`Estado: ${orderStatus.toUpperCase()}`, 130, 67);
      doc.text(`Pagamento: ${order.paymentMethod.toUpperCase()}`, 130, 72);

      // Items Table
      const tableData = order.items.map((item: any) => [
        item.productName,
        item.gameName,
        item.playerId,
        item.quantity,
        formatPrice(item.productPrice),
        formatPrice(item.productPrice * item.quantity)
      ]);

      autoTable(doc, {
        startY: 85,
        head: [["Produto", "Jogo", "ID Jogador", "Qtd", "Preço Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [249, 250, 251] },
        margin: { left: 20, right: 20 },
      });

      // Totals
      const finalY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("RESUMO", 130, finalY);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Subtotal:", 130, finalY + 7);
      doc.text(formatPrice(order.totalAmount), 170, finalY + 7, { align: "right" });
      
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("TOTAL:", 130, finalY + 15);
      doc.text(formatPrice(order.totalAmount), 170, finalY + 15, { align: "right" });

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
            Gere faturas profissionais em PDF para os seus clientes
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
              <h3 className="text-lg font-semibold">Pré-visualização da Fatura</h3>
              <p className="text-muted-foreground max-w-xs mt-2">
                Insira o número do pedido ao lado para buscar os dados e gerar o documento profissional.
              </p>
              
              <div className="mt-8 w-full max-w-md bg-white p-6 shadow-sm border rounded-lg text-left space-y-4 opacity-50">
                <div className="flex justify-between border-b pb-4">
                  <div>
                    <div className="h-4 w-32 bg-slate-200 rounded mb-2"></div>
                    <div className="h-3 w-24 bg-slate-100 rounded"></div>
                  </div>
                  <div className="h-4 w-20 bg-slate-200 rounded"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-100 rounded"></div>
                  <div className="h-3 w-full bg-slate-100 rounded"></div>
                  <div className="h-3 w-2/3 bg-slate-100 rounded"></div>
                </div>
                <div className="pt-4 border-t flex justify-end">
                  <div className="h-4 w-24 bg-slate-200 rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
