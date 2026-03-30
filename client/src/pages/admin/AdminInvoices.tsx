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
import { FileText, Loader2, Search, Mail, MessageSquare, Eye, Download, Upload, Image as ImageIcon } from "lucide-react";
import { formatPrice } from "@/const";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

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

      const primaryColor: [number, number, number] = [37, 99, 235];

      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 50, "F");

      const logoToUse = companyLogo || company.logo;

      if (logoToUse) {
        try {
          const logoBase64 = await loadImage(logoToUse);
          doc.addImage(logoBase64, "PNG", 20, 12, 25, 25);
        } catch (e) {
          doc.setFontSize(22);
          doc.setTextColor(...primaryColor);
          doc.text(company.name, 20, 25);
        }
      }

      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text(company.name, 50, 15);
      doc.text(`NIF: ${company.nif}`, 50, 20);
      doc.text(company.email, 50, 25);
      doc.text(company.phone, 50, 30);
      doc.text(company.address, 50, 35);
      doc.text("Site: https://recargas.morasio.shop", 50, 40);

      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.text("FATURA", 150, 25);
      doc.setFontSize(10);
      doc.text(`Nº ${order.orderNumber}`, 150, 32);

      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);
      doc.setFont("helvetica", "bold");
      doc.text("DADOS DO CLIENTE", 20, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${order.customerName}`, 20, 72);
      doc.text(`Telefone: ${order.customerPhone}`, 20, 77);
      if (order.customerEmail) doc.text(`Email: ${order.customerEmail}`, 20, 82);

      doc.setFont("helvetica", "bold");
      doc.text("DETALHES DA FATURA", 130, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Data: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 130, 72);

      const estadoTraduzido = STATUS_MAP[orderStatus] || orderStatus;
      doc.text(`Estado: ${estadoTraduzido.toUpperCase()}`, 130, 77);

      const tableData = order.items.map((item: any) => [
        "",
        `${item.productName}\n${item.gameName}`,
        item.playerId,
        item.quantity,
        formatPrice(item.productPrice),
        formatPrice(item.productPrice * item.quantity)
      ]);

      autoTable(doc, {
        startY: 95,
        head: [["", "Produto", "ID Jogador", "Qtd", "Preço Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
        columnStyles: { 0: { cellWidth: 20 } },
        bodyStyles: { minCellHeight: 22, valign: "middle" },
      });

      const table = (doc as any).lastAutoTable;

      for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];

        if (item.productImage) {
          try {
            const imgData = await loadImage(item.productImage);
            const cell = table.body[i].cells[0];

            const imgSize = 16;
            const imgX = cell.x + 2;
            const imgY = cell.y + (cell.height - imgSize) / 2;

            doc.addImage(imgData, "PNG", imgX, imgY, imgSize, imgSize);
          } catch (e) {}
        }
      }

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...primaryColor);
      doc.text("TOTAL:", 130, table.finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, table.finalY + 15, { align: "right" });

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(107, 114, 128);
      doc.text("Consulte o estado do seu pedido em:", 20, table.finalY + 30);

      doc.setTextColor(...primaryColor);
      doc.text(`https://recargas.morasio.shop/acompanhar-pedido?orderNumber=${order.orderNumber}`, 20, table.finalY + 36);

      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text("© Fatura Registrada e Processada Pela MD Recargas.", pageWidth / 2, pageHeight - 10, { align: "center" });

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

    const whatsappUrl = `https://wa.me/${order.customerPhone.replace(/\\D/g, "")}?text=${encodeURIComponent(customMessage)}`;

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

    } catch (error) {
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
      </div>
    </AdminLayout>
  );
}
