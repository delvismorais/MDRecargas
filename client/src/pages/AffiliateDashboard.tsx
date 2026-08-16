import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatPrice } from "@/const";
import { createAffiliateLink } from "@/lib/affiliate";
import { toast } from "sonner";
import { Loader2, Copy, TrendingUp, Wallet, Users, ArrowUpRight } from "lucide-react";
import { useLocation } from "wouter";

export default function AffiliateDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentDetails, setPaymentDetails] = useState("");

  const statsQuery = trpc.user.affiliate.stats.useQuery(undefined, {
    enabled: !!user,
  });

  const requestWithdrawalMutation = trpc.user.affiliate.requestWithdrawal.useMutation({
    onSuccess: () => {
      toast.success("Solicitação de saque enviada com sucesso!");
      statsQuery.refetch();
      setWithdrawalAmount("");
      setPaymentMethod("");
      setPaymentDetails("");
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao solicitar saque");
    },
  });

  useEffect(() => {
    if (!user) {
      setLocation("/login");
    }
  }, [user, setLocation]);

  if (statsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = statsQuery.data;
  const affiliateLink = stats?.affiliateCode ? createAffiliateLink(stats.affiliateCode) : "";

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência!");
  };

  const handleWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawalAmount) * 100; // converter para centavos
    if (isNaN(amount) || amount < 100000) {
      toast.error("O valor mínimo para saque é 1.000 Kz");
      return;
    }
    if (amount > (stats?.balance || 0)) {
      toast.error("Saldo insuficiente");
      return;
    }
    requestWithdrawalMutation.mutate({
      amount,
      paymentMethod,
      paymentDetails,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1 py-12">
        <div className="container max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold">Painel de Afiliado</h1>
              <p className="text-muted-foreground">Gerencie suas comissões e convites</p>
            </div>
            <Card className="bg-primary text-primary-foreground p-4 flex items-center gap-4">
              <div className="p-2 bg-white/20 rounded-lg">
                <Wallet className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs opacity-80 uppercase font-bold">Saldo Disponível</p>
                <p className="text-2xl font-bold">{formatPrice(stats?.balance || 0)}</p>
              </div>
            </Card>
          </div>

          {/* Affiliate Link Section */}
          <Card className="mb-8 border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Seu Link de Afiliado
              </CardTitle>
              <CardDescription>
                Compartilhe este link e ganhe 10% de comissão em cada venda concluída.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input readOnly value={affiliateLink} className="bg-slate-100 font-mono" />
                <Button onClick={() => copyToClipboard(affiliateLink)} variant="outline">
                  <Copy className="h-4 w-4 mr-2" /> Copiar
                </Button>
              </div>
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-sm text-blue-800">
                  <strong>Seu Código:</strong> <code className="bg-blue-200 px-2 py-0.5 rounded font-bold">{stats?.affiliateCode}</code>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Ganho</CardDescription>
                <CardTitle className="text-2xl">{formatPrice(stats?.totalEarned || 0)}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-xs text-green-600">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Comissões confirmadas
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Comissões Pendentes</CardDescription>
                <CardTitle className="text-2xl">{formatPrice(stats?.pendingCommissions || 0)}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">Aguardando conclusão do pedido</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Vendas atribuídas</CardDescription>
                <CardTitle className="text-2xl">{stats?.totalSales || 0}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">Pedidos que chegaram pelo seu código</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Valor vendido</CardDescription>
                <CardTitle className="text-2xl">{formatPrice(stats?.totalSalesAmount || 0)}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">Volume total dos pedidos atribuídos</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Withdrawal Form */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>Solicitar Saque</CardTitle>
                  <CardDescription>O valor mínimo para saque é 1.000 Kz.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleWithdrawal} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount">Valor (Kz)</Label>
                      <Input
                        id="amount"
                        type="number"
                        placeholder="Ex: 1000"
                        value={withdrawalAmount}
                        onChange={(e) => setWithdrawalAmount(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="method">Método de Recebimento</Label>
                      <Input
                        id="method"
                        placeholder="Ex: IBAN BAI, PayPay AO"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="details">Dados para Pagamento</Label>
                      <Input
                        id="details"
                        placeholder="Ex: Seu IBAN ou Número PayPay"
                        value={paymentDetails}
                        onChange={(e) => setPaymentDetails(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={requestWithdrawalMutation.isPending}>
                      {requestWithdrawalMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 mr-2" />
                      )}
                      Solicitar Levantamento
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Commissions History */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Comissões</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Pedido</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats?.commissions.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            Nenhuma comissão registrada ainda.
                          </TableCell>
                        </TableRow>
                      ) : (
                        stats?.commissions.map((comm) => (
                          <TableRow key={comm.id}>
                            <TableCell>{new Date(comm.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>#{comm.orderId}</TableCell>
                            <TableCell className="font-medium text-green-600">
                              {formatPrice(comm.amount)}
                            </TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                comm.status === 'valid' ? 'bg-green-100 text-green-700' :
                                comm.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {comm.status === 'valid' ? 'Válida' : comm.status === 'pending' ? 'Pendente' : 'Cancelada'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className="mt-8">
                <CardHeader>
                  <CardTitle>Vendas atribuídas</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Pedido</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {!stats?.sales?.length ? (
                        <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Nenhuma venda atribuída ainda.</TableCell></TableRow>
                      ) : stats.sales.map((sale) => (
                        <TableRow key={sale.id}>
                          <TableCell>{new Date(sale.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>#{sale.orderNumber}</TableCell>
                          <TableCell>{formatPrice(sale.totalAmount)}</TableCell>
                          <TableCell>{sale.status}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className="mt-8">
                <CardHeader>
                  <CardTitle>Histórico de Saques</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats?.withdrawals.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            Nenhum saque solicitado ainda.
                          </TableCell>
                        </TableRow>
                      ) : (
                        stats?.withdrawals.map((w) => (
                          <TableRow key={w.id}>
                            <TableCell>{new Date(w.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell className="font-medium">{formatPrice(w.amount)}</TableCell>
                            <TableCell>{w.paymentMethod}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                w.status === 'completed' ? 'bg-green-100 text-green-700' :
                                w.status === 'pending' ? 'bg-blue-100 text-blue-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {w.status === 'completed' ? 'Concluído' : w.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
