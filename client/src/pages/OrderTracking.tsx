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
import { Search, Package, CheckCircle, Clock, XCircle, AlertCircle, Download, Loader2, CreditCard, BadgeCheck, PackageCheck, RotateCcw } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";
const statusMeta: Record<string, { label: string; description: string; icon: any; accent: string; panel: string }> = {
  pending: {
    label: "Aguardando pagamento",
    description: "Recebemos o seu pedido. Faça o pagamento e envie o comprovativo para a equipa confirmar a recarga.",
    icon: Clock,
    accent: "#f5b721",
    panel: "border-[#f5b721]/30 bg-[#f5b721]/10 text-[#8b5a00]",
  },
  paid: {
    label: "Pagamento confirmado",
    description: "O pagamento foi confirmado ou coberto por benefícios. A equipa já pode iniciar a preparação da recarga.",
    icon: BadgeCheck,
    accent: "#159b75",
    panel: "border-[#159b75]/30 bg-[#159b75]/10 text-[#08684f]",
  },
  processing: {
    label: "Recarga em processamento",
    description: "A sua recarga está a ser preparada. Mantenha-se nesta página para acompanhar a próxima atualização.",
    icon: PackageCheck,
    accent: "#ee3c2d",
    panel: "border-[#ee3c2d]/30 bg-[#ee3c2d]/10 text-[#a4271c]",
  },
  completed: {
    label: "Pedido concluído",
    description: "A recarga foi concluída com sucesso. Obrigado por escolher a MD Recargas.",
    icon: CheckCircle,
    accent: "#159b75",
    panel: "border-[#159b75]/30 bg-[#159b75]/10 text-[#08684f]",
  },
  cancelled: {
    label: "Pedido cancelado",
    description: "Este pedido foi cancelado. Se precisar de apoio, fale com a equipa pelo WhatsApp.",
    icon: XCircle,
    accent: "#ee3c2d",
    panel: "border-[#ee3c2d]/30 bg-[#ee3c2d]/10 text-[#a4271c]",
  },
  refunded: {
    label: "Pedido reembolsado",
    description: "O pedido foi reembolsado. Caso tenha dúvidas, contacte a equipa com o número do pedido.",
    icon: RotateCcw,
    accent: "#667085",
    panel: "border-[#667085]/30 bg-[#667085]/10 text-[#475467]",
  },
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
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/pedido/:trackingCode");
  const trackingCodeFromUrl = params?.trackingCode;

  const [orderNumber, setOrderNumber] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [searchPhone, setSearchPhone] = useState("");
  const [trackingToken, setTrackingToken] = useState("");
  const [searchTrackingToken, setSearchTrackingToken] = useState("");
  const [shortTrackingCode, setShortTrackingCode] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Códigos curtos resolvem o pedido automaticamente. URLs antigas continuam compatíveis.
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const orderFromQuery = queryParams.get("orderNumber") || "";
    const tokenFromQuery = queryParams.get("trackingToken") || "";
    const pathValue = (match && trackingCodeFromUrl ? decodeURIComponent(trackingCodeFromUrl) : "").trim();

    if (/^(?!MD)[A-Za-z0-9]{7}$/i.test(pathValue)) {
      setShortTrackingCode(pathValue);
    } else {
      const finalOrderNumber = (pathValue || orderFromQuery).trim();
      if (finalOrderNumber) {
        setOrderNumber(finalOrderNumber);
        setSearchNumber(finalOrderNumber);
      }
    }
    if (tokenFromQuery) {
      setTrackingToken(tokenFromQuery);
      setSearchTrackingToken(tokenFromQuery);
    }
  }, [match, trackingCodeFromUrl]);

  const shortOrderQuery = trpc.orders.resolveTrackingCode.useQuery(
    { code: shortTrackingCode },
    { enabled: Boolean(shortTrackingCode), retry: 1 },
  );
  const legacyOrderQuery = trpc.orders.getByNumber.useQuery(
    {
      orderNumber: searchNumber || "",
      customerPhone: searchPhone.trim().length >= 6 ? searchPhone : undefined,
      trackingToken: searchTrackingToken || undefined,
    },
    { enabled: !shortTrackingCode && !!searchNumber && (!!searchPhone.trim() || !!searchTrackingToken) && searchNumber !== ":orderNumber" },
  );
  const order = shortOrderQuery.data || legacyOrderQuery.data;
  const isLoading = shortTrackingCode ? shortOrderQuery.isLoading : legacyOrderQuery.isLoading;
  const error = shortTrackingCode ? shortOrderQuery.error : legacyOrderQuery.error;

  useEffect(() => {
    if (shortOrderQuery.data) {
      setOrderNumber(shortOrderQuery.data.orderNumber);
      setSearchNumber(shortOrderQuery.data.orderNumber);
      setTrackingToken(shortOrderQuery.data.trackingToken || shortTrackingCode);
    }
  }, [shortOrderQuery.data?.id, shortTrackingCode]);

  useEffect(() => {
    if (order?.customerPhone) {
      setCustomerPhone((current) => current || order.customerPhone);
      setSearchPhone((current) => current || order.customerPhone);
      setTrackingToken((current) => current || order.trackingToken || "");
    }
  }, [order?.customerPhone, order?.trackingToken]);

  const { data: notifications } = trpc.notifications.getByOrderId.useQuery(order?.id || 0, {
    enabled: !!order?.id,
  });

  const { data: companyData } = trpc.admin.settings.getInvoiceCompanyInfo.useQuery();

  const handleDownloadInvoice = async () => {
    if (!order) return;
    setIsGenerating(true);
    try {
      const company = companyData?.company || { name: "MD Recargas", nif: "5002678500", email: "recargas@morasio.online", phone: "+244 973 929 712", address: "Luanda, Angola", logo: "" };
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
      doc.text("Site: https://recargas.morasio.online", 50, 40);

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
      url: `${window.location.origin}${window.location.pathname}`,
      type: 'website',
      noindex: true,
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'acompanhar', 'pedido', 'rastreamento'],
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !customerPhone.trim()) {
      toast.error("Informe o número do pedido e o telefone usado na compra.");
      return;
    }
    setSearchNumber(orderNumber.trim());
    setSearchPhone(customerPhone.trim());
    setSearchTrackingToken("");
    setShortTrackingCode("");
  };

  const currentStatus = order ? (statusMeta[order.status] || statusMeta.pending) : statusMeta.pending;
  const StatusIcon = currentStatus.icon;
  const progressIndex: Record<string, number> = { pending: 1, paid: 2, processing: 3, completed: 4 };
  const currentProgress = order ? (progressIndex[order.status] || 0) : 0;
  const timeline = [
    { label: "Pedido recebido", note: "Pedido criado com sucesso", icon: Package },
    { label: "Pagamento confirmado", note: "Comprovativo validado pela equipa", icon: BadgeCheck },
    { label: "Recarga em processamento", note: "Preparação e entrega em curso", icon: PackageCheck },
    { label: "Pedido concluído", note: "Recarga entregue ao cliente", icon: CheckCircle },
  ];

  return (
    <div className="md-legacy-page md-track-page min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        <section className="md-page-hero">
          <div className="container relative pb-10 pt-24 md:pb-14 md:pt-32 lg:pr-[310px]">
            <p className="mb-4 text-[11px] font-black uppercase tracking-[.2em] text-[#f5b721]">Compra sob controlo</p>
            <h1 className="md-page-title">Acompanhe<br /><span className="text-[#f5b721]">o pedido.</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 md:text-lg">Consulte o pedido com o número de referência e o telefone usado na compra.</p>
            <RecarguinhaHint compact pose="support" message={RECARGUINHA_PHRASES.tracking} className="mx-auto mt-8 lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2 [&_p]:text-white/75 [&_p:first-of-type]:text-[#f5b721]" />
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
                <div>
                  <Label htmlFor="customerPhone">Telefone usado na compra</Label>
                  <Input
                    id="customerPhone"
                    type="tel"
                    placeholder="Ex: 923 000 000"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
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
          {(searchNumber || shortTrackingCode) && (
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
                  {/* Estado do pedido */}
                  <Card className="md-track-panel overflow-hidden border-black/10 shadow-[5px_5px_0_rgba(23,23,23,.08)]">
                    <CardHeader className="border-b border-black/8 bg-[#fffefb] pb-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-[.16em] text-black/42">Acompanhamento em tempo real</p>
                          <CardTitle className="mt-1 text-xl">Estado do pedido</CardTitle>
                        </div>
                        <Badge className="w-fit rounded-none border-0 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.1em] text-[#171717]" style={{ backgroundColor: currentStatus.accent }}>
                          {currentStatus.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                      <div className="flex gap-4 border-l-4 pl-4" style={{ borderColor: currentStatus.accent }}>
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${currentStatus.accent}1A`, color: currentStatus.accent }}>
                          <StatusIcon className="h-7 w-7" strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-[.13em] text-black/42">Pedido #{order.orderNumber}</p>
                          <p className="mt-1 font-display text-2xl font-black uppercase leading-none text-[#171717]">{currentStatus.label}</p>
                          <p className="mt-2 text-sm text-black/56">Atualizado a partir do registo do pedido em {new Date(order.createdAt).toLocaleString("pt-AO")}</p>
                        </div>
                      </div>

                      <p className={`border px-4 py-3 text-sm leading-6 ${currentStatus.panel}`}>
                        {currentStatus.description}
                      </p>

                      {order.totalAmount === 0 && (order.pointsUsed > 0 || order.affiliateBalanceUsed > 0) && ["paid", "processing", "completed"].includes(order.status) && (
                        <div className="border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-6 text-emerald-900">
                          <p className="font-bold">Pagamento integral confirmado com benefícios.</p>
                          <p className="mt-1">Foram usados {order.pointsUsed || 0} ponto(s) e {formatPrice(order.affiliateBalanceUsed || 0)} de saldo afiliado. Não é necessário enviar comprovativo.</p>
                        </div>
                      )}

                      {order.status === "pending" && <Button onClick={() => setLocation("/sucesso?orderNumber=" + encodeURIComponent(order.orderNumber) + "&trackingToken=" + encodeURIComponent(order.trackingToken || searchTrackingToken || trackingToken))} className="md-gold-button h-12 w-full rounded-none text-[10px] font-black uppercase tracking-[.12em]"><CreditCard className="mr-2 h-4 w-4" />Ver pagamento e enviar comprovativo</Button>}

                      {['cancelled', 'refunded'].includes(order.status) ? (
                        <div className="border border-black/10 bg-black/[.025] px-4 py-4 text-sm text-black/60">Para esclarecer este estado, contacte o suporte pelo WhatsApp com o número <strong>#{order.orderNumber}</strong>.</div>
                      ) : (
                        <div className="relative space-y-0 border-l border-black/12 pl-6 sm:pl-8">
                          {timeline.map((step, index) => {
                            const StepIcon = step.icon;
                            const complete = currentProgress >= index + 1;
                            const active = currentProgress === index + 1;
                            return <div key={step.label} className="relative pb-6 last:pb-0">
                              <span className="absolute -left-[37px] top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-[#fffefb] sm:-left-[45px]" style={{ borderColor: complete ? currentStatus.accent : '#d7d2c8', color: complete ? currentStatus.accent : '#aaa39a' }}><StepIcon className="h-3.5 w-3.5" strokeWidth={active ? 2.8 : 2} /></span>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className={`text-sm font-bold ${complete ? 'text-[#171717]' : 'text-black/40'}`}>{step.label}</p>{active && <span className="text-[9px] font-black uppercase tracking-[.12em]" style={{ color: currentStatus.accent }}>Etapa atual</span>}</div>
                              <p className="mt-1 text-xs text-black/48">{step.note}</p>
                            </div>;
                          })}
                        </div>
                      )}

                      <Button onClick={handleDownloadInvoice} disabled={isGenerating} className="w-full gap-2 rounded-none border-black/15 bg-[#fffefb] text-[#171717] hover:border-[#f5b721] hover:bg-[#f8f6f0]" variant="outline" size="lg">
                        {isGenerating ? <><Loader2 className="h-4 w-4 animate-spin" />A preparar fatura...</> : <><Download className="h-4 w-4" />Baixar fatura em PDF</>}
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
                          <p className="text-sm text-muted-foreground">Estado atual</p>
                          <p className="font-medium">{currentStatus.label}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Itens</p>
                          <p className="font-medium">Veja detalhes abaixo</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Valor Total</p>
                          <p className="font-medium text-[#a76e00]">{formatPrice(order.totalAmount)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Telefone usado na compra</p>
                          <p className="font-medium">{order.customerPhone || "Não informado"}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Método de pagamento</p>
                          <p className="font-medium capitalize">{order.totalAmount === 0 && (order.pointsUsed > 0 || order.affiliateBalanceUsed > 0) ? "Pontos e saldo afiliado" : order.paymentMethod.replace('_', ' ')}</p>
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
