import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Search, FileText, Download, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";
import { generateInvoicePdf } from "@/lib/invoicePdf";

const STATUS_MAP: Record<string, string> = {
  completed: "Concluído",
  pending: "Pendente",
  processing: "Processado",
  paid: "Pago",
  cancelled: "Cancelado",
  refunded: "Reembolsado"
};

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  paid: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-800",
  refunded: "bg-orange-100 text-orange-800"
};

export default function PublicInvoiceDownload() {
  const [orderNumber, setOrderNumber] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [searchNumber, setSearchNumber] = useState("");
  const [searchPhone, setSearchPhone] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: companyData } = trpc.admin.settings.getInvoiceCompanyInfo.useQuery();

  const { data: order, isLoading, error } = trpc.orders.getByNumber.useQuery(
    { orderNumber: searchNumber || "", customerPhone: searchPhone || "" },
    { enabled: !!searchNumber && !!searchPhone },
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim()) {
      toast.error("Por favor, insira o número do pedido");
      return;
    }
    if (!customerPhone.trim()) {
      toast.error("Informe também o telefone usado na compra.");
      return;
    }
    setIsSearching(true);
    setSearchNumber(orderNumber.trim());
    setSearchPhone(customerPhone.trim());
    setTimeout(() => setIsSearching(false), 500);
  };

  const handleDownloadPDF = async () => {
    if (!order) return;

    setIsGenerating(true);
    try {
      const company = companyData?.company || {
        name: "MD Recargas",
        nif: "5002678500",
        email: "recargas@morasio.online",
        phone: "+244 973 929 712",
        address: "Luanda, Angola",
        logo: "/logo.png",
      };

      await generateInvoicePdf({
        order,
        company: { ...company, logo: company.logo || "/logo.png" },
        status: order.status,
        trackingUrl: order.trackingToken
          ? `${window.location.origin}/pedido/${encodeURIComponent(order.trackingToken)}`
          : `${window.location.origin}/acompanhar-pedido`,
      });

      toast.success("Fatura baixada com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      toast.error("Erro ao gerar a fatura. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };


  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container max-w-4xl">
          {/* Seção de Busca */}
          <div className="mb-12">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Baixar Sua Fatura
                </CardTitle>
                <CardDescription>
                  Confirme o número do pedido e o telefone usado na compra para baixar a fatura em PDF
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSearch} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="orderNumber">Número do Pedido</Label>
                    <div className="flex gap-2">
                      <Input
                        id="orderNumber"
                        placeholder="Ex: MD12345"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                        disabled={isSearching}
                      />
                      <Button 
                        type="submit" 
                        disabled={isSearching || !orderNumber.trim()}
                        className="gap-2"
                      >
                        {isSearching && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Search className="h-4 w-4" />
                        Buscar
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerPhone">Telefone usado na compra</Label>
                    <Input
                      id="customerPhone"
                      type="tel"
                      placeholder="Ex: 923 000 000"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      disabled={isSearching}
                    />
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Resultado da Busca */}
          {isLoading && (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}

          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="py-8">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="font-semibold text-red-900">Pedido não encontrado</p>
                    <p className="text-sm text-red-700">Verifique o número do pedido e tente novamente.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {order && (
            <div className="space-y-6">
              {/* Informações do Pedido */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Pedido #{order.orderNumber}</CardTitle>
                      <CardDescription>
                        {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                          year: "numeric",
                          month: "long",
                          day: "numeric"
                        })}
                      </CardDescription>
                    </div>
                    <Badge className={STATUS_COLORS[order.status] || "bg-gray-100 text-gray-800"}>
                      {STATUS_MAP[order.status] || order.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Dados do Cliente */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold mb-3 text-sm uppercase text-muted-foreground">Cliente</h4>
                      <div className="space-y-2">
                        <p><strong>Nome:</strong> {order.customerName}</p>
                        <p><strong>Telefone:</strong> {order.customerPhone}</p>
                        {order.customerEmail && (
                          <p><strong>Email:</strong> {order.customerEmail}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3 text-sm uppercase text-muted-foreground">Detalhes</h4>
                      <div className="space-y-2">
                        <p><strong>Método de Pagamento:</strong> {order.paymentMethod}</p>
                        <p><strong>Valor Total:</strong> <span className="text-lg font-bold text-primary">{formatPrice(order.totalAmount)}</span></p>
                      </div>
                    </div>
                  </div>

                  {/* Itens do Pedido */}
                  <div>
                    <h4 className="font-semibold mb-3 text-sm uppercase text-muted-foreground">Itens</h4>
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted">
                          <tr>
                            <th className="px-4 py-2 text-left">Produto</th>
                            <th className="px-4 py-2 text-center">Qtd</th>
                            <th className="px-4 py-2 text-right">Preço</th>
                            <th className="px-4 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item: any, idx: number) => (
                            <tr key={idx} className="border-t">
                              <td className="px-4 py-3">
                                <div>
                                  <p className="font-medium">{item.productName}</p>
                                  <p className="text-xs text-muted-foreground">{item.gameName}</p>
                                  {item.playerId && (
                                    <p className="text-xs text-muted-foreground">
                                      <span className="font-medium">{getItemIdLabel(item.productSubtype, item.categoryType)}:</span> {getItemIdValue(item)}
                                    </p>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">{item.quantity}</td>
                              <td className="px-4 py-3 text-right">{formatPrice(item.productPrice)}</td>
                              <td className="px-4 py-3 text-right font-semibold">{formatPrice(item.productPrice * item.quantity)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Resumo */}
                  <div className="flex justify-end">
                    <div className="w-full md:w-64">
                      <div className="bg-muted p-4 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-bold">TOTAL:</span>
                          <span className="text-2xl font-bold text-primary">{formatPrice(order.totalAmount)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Botão de Download */}
                  <div className="flex gap-3">
                    <Button 
                      onClick={handleDownloadPDF}
                      disabled={isGenerating}
                      className="gap-2 flex-1"
                      size="lg"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Gerando PDF...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          Baixar Fatura em PDF
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Informações Adicionais */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="py-4">
                  <div className="flex gap-3">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-blue-900">Fatura Segura</p>
                      <p className="text-blue-800">Esta fatura é gerada automaticamente e contém todas as informações do seu pedido. Você pode baixá-la quantas vezes precisar.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Instruções Iniciais */}
          {!order && !error && !isLoading && (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground mb-4">
                  Insira o número do seu pedido acima para visualizar e baixar sua fatura.
                </p>
                <p className="text-sm text-muted-foreground">
                  O número do pedido começa com "MD" seguido de números, exemplo: MD12345
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
