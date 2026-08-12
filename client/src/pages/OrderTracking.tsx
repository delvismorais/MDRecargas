import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Search, Package, CheckCircle, Clock, XCircle, AlertCircle, Download, Loader2, CreditCard } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";
const statusIcons: Record<string, any> = {
  pending: Clock,
  paid: CheckCircle,
  processing: Package,
  completed: CheckCircle,
  cancelled: XCircle,
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500",
  paid: "bg-blue-500",
  processing: "bg-purple-500",
  completed: "bg-green-500",
  cancelled: "bg-red-500",
};

const statusLabels: Record<string, string> = {
  pending: "Pendente",
  paid: "Pago",
  processing: "Processando",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const statusDescriptions: Record<string, string> = {
  pending: "Seu pedido foi recebido e está aguardando confirmação de pagamento.",
  paid: "Pagamento confirmado! Estamos processando sua recarga.",
  processing: "Sua recarga está sendo processada. Você receberá em breve.",
  completed: "Recarga concluída com sucesso! Verifique sua conta.",
  cancelled: "Este pedido foi cancelado.",
};

const compressImage = (base64: string, quality: number = 0.6): Promise<string> => {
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
    img.onerror = () => resolve(base64);
    img.src = base64;
  });
};

const loadImage = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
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

export default function OrderTracking() {
  const [match, params] = useRoute("/pedido/:orderNumber");
  const orderNumberFromUrl = params?.orderNumber;
  
  const [orderNumber, setOrderNumber] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Carregar o pedido automaticamente quando a página carrega com um parâmetro de URL
  useEffect(() => {
    let finalOrderNumber = "";
    
    // Prioriza o parâmetro da rota dinâmica (/pedido/:orderNumber)
    if (match && orderNumberFromUrl && orderNumberFromUrl.trim()) {
      finalOrderNumber = decodeURIComponent(orderNumberFromUrl).trim();
    } else {
      // Fallback: tenta pegar da query string (?orderNumber=...)
      const queryParams = new URLSearchParams(window.location.search);
      const orderFromQuery = queryParams.get("orderNumber");
      if (orderFromQuery) {
        finalOrderNumber = decodeURIComponent(orderFromQuery).trim();
      }
    }

    if (finalOrderNumber) {
      setOrderNumber(finalOrderNumber);
      setSearchNumber(finalOrderNumber);
    }
  }, [match, orderNumberFromUrl]);

  const { data: order, isLoading, error } = trpc.orders.getByNumber.useQuery(searchNumber || "", {
    enabled: !!searchNumber && searchNumber.trim() !== "" && searchNumber !== ":orderNumber",
  });

  const { data: notifications } = trpc.notifications.getByOrderId.useQuery(order?.id || 0, {
    enabled: !!order?.id,
  });

  const { data: companyData } = trpc.admin.settings.getInvoiceCompanyInfo.useQuery();

  const handleDownloadInvoice = async () => {
    if (!order) return;
    setIsGenerating(true);
    try {
      const company = companyData?.company || { name: "MD Recargas", nif: "5002678500", email: "recargas@morasio.shop", phone: "+244 973 929 712", address: "Luanda, Angola", logo: "" };
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      const primaryColor: [number, number, number] = [37, 99, 235];

      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 50, "F");

      if (company.logo) {
        try {
          let logoBase64 = await loadImage(company.logo);
          logoBase64 = await compressImage(logoBase64, 0.6);
          doc.addImage(logoBase64, "JPEG", 20, 12, 25, 25, undefined, "FAST");
        } catch {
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
      doc.text(`N\u00ba ${order.orderNumber}`, 150, 32);

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("DADOS DO CLIENTE", 20, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Nome: ${order.customerName}`, 20, 72);
      doc.text(`Telefone: ${order.customerPhone}`, 20, 77);
      if (order.customerEmail) {
        doc.text(`Email: ${order.customerEmail}`, 20, 82);
      }

      doc.setFont("helvetica", "bold");
      doc.text("DETALHES DA FATURA", 130, 65);
      doc.setFont("helvetica", "normal");
      doc.text(`Data: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}`, 130, 72);
      const statusLabelsMap: Record<string, string> = { completed: "Conclu\u00eddo", pending: "Pendente", processing: "Processado", paid: "Pago", cancelled: "Cancelado", refunded: "Reembolsado" };
      const estadoTraduzido = statusLabelsMap[order.status] || order.status;
      doc.text(`Estado: ${estadoTraduzido.toUpperCase()}`, 130, 77);

      const tableData = (order as any).items?.map((item: any) => [
        "",
        `${item.productName}\n${item.gameName}`,
        getItemIdValue(item),
        item.quantity.toString(),
        formatPrice(item.productPrice),
        formatPrice(item.productPrice * item.quantity)
      ]) || [];

      // Campo de identificação dinâmico
      const firstItemPdf = (order as any).items?.[0];
      const idLabel = getItemIdLabel(firstItemPdf?.productSubtype, firstItemPdf?.categoryType);

      autoTable(doc, {
        startY: 95,
        head: [["", "Produto", idLabel, "Qtd", "Preço Unit.", "Total"]],
        body: tableData,
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
        columnStyles: { 0: { cellWidth: 20 } },
        bodyStyles: { minCellHeight: 22, valign: "middle" }
      });

      const table = (doc as any).lastAutoTable;
      if ((order as any).items) {
        for (let i = 0; i < (order as any).items.length; i++) {
          const item = (order as any).items[i];
          if (item.productImage) {
            try {
              let imgData = await loadImage(item.productImage);
              imgData = await compressImage(imgData, 0.5);
              const cell = table.body[i].cells[0];
              const imgSize = 16;
              const imgX = cell.x + 2;
              const imgY = cell.y + (cell.height - imgSize) / 2;
              doc.addImage(imgData, "JPEG", imgX, imgY, imgSize, imgSize, undefined, "FAST");
            } catch {}
          }
        }
      }

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...primaryColor);
      doc.text("TOTAL:", 130, table.finalY + 15);
      doc.text(formatPrice(order.totalAmount), 190, table.finalY + 15, { align: "right" });

      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text("\u00a9 Fatura Registrada e Processada Pela MD Recargas.", pageWidth / 2, pageHeight - 10, { align: "center" });

      doc.save(`Fatura_${order.orderNumber}.pdf`);
      toast.success("Fatura baixada com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      toast.error("Erro ao gerar fatura. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    setSEOTags({
      title: `Acompanhar Pedido | ${APP_TITLE}`,
      description: 'Acompanhe o status do seu pedido em tempo real. Digite o número do seu pedido para ver todos os detalhes.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'acompanhar', 'pedido', 'rastreamento'],
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderNumber.trim()) {
      setSearchNumber(orderNumber.trim());
    }
  };

  const StatusIcon = order ? statusIcons[order.status] : Clock;

  return (
    <div className="md-legacy-page md-track-page min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        <section className="md-page-hero">
          <div className="container pb-10 pt-24 md:pb-14 md:pt-32">
            <p className="mb-4 text-[11px] font-black uppercase tracking-[.2em] text-[#f5b721]">Compra sob controlo</p>
            <h1 className="md-page-title">Acompanhe<br /><span className="text-[#f5b721]">o pedido.</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 md:text-lg">Consulte cada etapa da sua recarga com o número de pedido utilizado na compra.</p>
          </div>
        </section>
        <div className="md-page-wrap">
        <div className="container max-w-3xl">

          {/* Search Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
          >
          <Card className="md-track-panel mb-6 sm:mb-8">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="space-y-4">
                <div>
                  <Label htmlFor="orderNumber">Número do Pedido</Label>
                  <Input
                    id="orderNumber"
                    placeholder="Ex: MD1734535890123"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full gap-2" disabled={isLoading}>
                  <Search className="h-4 w-4" />
                  {isLoading ? "Buscando..." : "Buscar Pedido"}
                </Button>
              </form>
            </CardContent>
          </Card>
          </motion.div>

          {/* Order Details */}
          {searchNumber && (
            <>
              {isLoading ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">Carregando pedido...</p>
                  </CardContent>
                </Card>
              ) : error || !order ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <AlertCircle className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-bold mb-2">Pedido não encontrado</h3>
                    <p className="text-muted-foreground">
                      Verifique o número do pedido e tente novamente.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {/* Status Card */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Status do Pedido</CardTitle>
                        <Badge className={statusColors[order.status]}>
                          {statusLabels[order.status]}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className={`h-16 w-16 rounded-full ${statusColors[order.status]} bg-opacity-10 flex items-center justify-center flex-shrink-0`}>
                          <StatusIcon className={`h-8 w-8 ${statusColors[order.status].replace('bg-', 'text-')}`} />
                        </div>
                        <div>
                          <p className="font-bold text-lg">{order.orderNumber}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(order.createdAt).toLocaleString("pt-AO")}
                          </p>
                        </div>
                      </div>

                      <p className="md-status-note text-sm p-3 rounded">
                        {statusDescriptions[order.status]}
                      </p>

                      {order.status === "pending" && <Button onClick={() => setLocation(`/sucesso?orderNumber=${order.orderNumber}`)} className="md-gold-button h-12 w-full rounded-none text-[10px] font-black uppercase tracking-[.12em]"><CreditCard className="mr-2 h-4 w-4" /> Ver pagamento e enviar comprovativo</Button>}

                      {/* Status Timeline */}
                      <div className="space-y-4">
                        <div className={`flex items-center gap-3 ${['pending', 'paid', 'processing', 'completed'].includes(order.status) ? 'text-foreground' : 'text-muted-foreground'}`}>
                          <div className={`h-3 w-3 rounded-full ${['pending', 'paid', 'processing', 'completed'].includes(order.status) ? 'bg-primary' : 'bg-muted'}`} />
                          <span className="text-sm font-medium">Pedido Recebido</span>
                        </div>
                        <div className={`flex items-center gap-3 ${['paid', 'processing', 'completed'].includes(order.status) ? 'text-foreground' : 'text-muted-foreground'}`}>
                          <div className={`h-3 w-3 rounded-full ${['paid', 'processing', 'completed'].includes(order.status) ? 'bg-primary' : 'bg-muted'}`} />
                          <span className="text-sm font-medium">Pagamento Confirmado</span>
                        </div>
                        <div className={`flex items-center gap-3 ${['processing', 'completed'].includes(order.status) ? 'text-foreground' : 'text-muted-foreground'}`}>
                          <div className={`h-3 w-3 rounded-full ${['processing', 'completed'].includes(order.status) ? 'bg-primary' : 'bg-muted'}`} />
                          <span className="text-sm font-medium">Processando Recarga</span>
                        </div>
                        <div className={`flex items-center gap-3 ${order.status === 'completed' ? 'text-foreground' : 'text-muted-foreground'}`}>
                          <div className={`h-3 w-3 rounded-full ${order.status === 'completed' ? 'bg-primary' : 'bg-muted'}`} />
                          <span className="text-sm font-medium">Recarga Concluída</span>
                        </div>
                      </div>

                      {/* Botão Baixar Fatura */}
                      <Button
                        onClick={handleDownloadInvoice}
                        disabled={isGenerating}
                        className="w-full gap-2 mt-4"
                        variant="outline"
                        size="lg"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Gerando Fatura...
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" />
                            Baixar Fatura em PDF
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Order Info */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Detalhes do Pedido</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Status do Pedido</p>
                          <p className="font-medium capitalize">{order.status}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Itens</p>
                          <p className="font-medium">Veja detalhes abaixo</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Valor Total</p>
                          <p className="font-medium text-primary">{formatPrice(order.totalAmount)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Método de Pagamento</p>
                          <p className="font-medium capitalize">{order.paymentMethod.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Data do Pedido</p>
                          <p className="font-medium">{new Date(order.createdAt).toLocaleDateString("pt-AO")}</p>
                        </div>
                      </div>

                      {order.notes && (
                        <div>
                          <p className="text-sm text-muted-foreground">Observações</p>
                          <p className="text-sm">{order.notes}</p>
                        </div>
                      )}

                      {order.adminNotes && (
                        <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded">
                          <p className="text-sm text-muted-foreground">Notas do Admin</p>
                          <p className="text-sm">{order.adminNotes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Order Items */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Itens do Pedido</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {(order as any).items && (order as any).items.length > 0 ? (
                        <div className="space-y-3">
                          {(order as any).items.map((item: any, index: number) => (
                            <div key={index} className="flex justify-between items-start p-3 border rounded">
                              <div className="flex-1">
                                <p className="font-medium">{item.gameName}</p>
                                <p className="text-sm text-muted-foreground">{item.productName}</p>
                                {item.playerId && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    <span className="font-medium">{getItemIdLabel(item.productSubtype, item.categoryType)}:</span> {getItemIdValue(item)}
                                  </p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="font-bold">{formatPrice(item.productPrice)}</p>
                                <p className="text-xs text-muted-foreground">Qtd: {item.quantity}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-6">Nenhum item encontrado</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Notifications */}
                  {notifications && notifications.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Histórico de Notificações</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {notifications.map((notif: any) => (
                            <div key={notif.id} className="p-3 border rounded bg-muted/30">
                              <p className="font-medium text-sm">{notif.title}</p>
                              <p className="text-xs text-muted-foreground mt-1">{notif.message}</p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(notif.createdAt).toLocaleString("pt-AO")}
                              </p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
