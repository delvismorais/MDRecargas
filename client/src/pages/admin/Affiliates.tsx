import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { toast } from "sonner";
import { Loader2, Check, X, Users, TrendingUp, Wallet, ArrowUpRight, Search, DollarSign, Calendar, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminAffiliates() {
  const [activeTab, setActiveTab] = useState("withdrawals");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAffiliate, setSelectedAffiliate] = useState<any>(null);

  const { data: stats, isLoading: isLoadingStats } = trpc.adminAffiliates.getStats.useQuery();
  const { data: withdrawals, isLoading: isLoadingWithdrawals, refetch: refetchWithdrawals } = trpc.adminAffiliates.listWithdrawals.useQuery();
  const { data: affiliates, isLoading: isLoadingAffiliates } = trpc.adminAffiliates.listAffiliates.useQuery();

  const approveMutation = trpc.adminAffiliates.updateWithdrawalStatus.useMutation({
    onSuccess: () => {
      toast.success("Saque atualizado com sucesso!");
      refetchWithdrawals();
    },
    onError: () => {
      toast.error("Erro ao atualizar status");
    }
  });

  const handleUpdateStatus = async (id: number, status: 'completed' | 'rejected') => {
    try {
      await approveMutation.mutateAsync({ id, status });
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado para a área de transferência!");
  };

  const filteredAffiliates = affiliates?.filter(a => 
    a.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.affiliateCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate additional stats
  const totalPendingAmount = withdrawals?.reduce((sum, w) => w.status === 'pending' ? sum + w.amount : sum, 0) || 0;
  const totalCompletedAmount = withdrawals?.reduce((sum, w) => w.status === 'completed' ? sum + w.amount : sum, 0) || 0;

  return (
    <div className="container mx-auto py-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Sistema de Afiliados</h1>
          <p className="text-muted-foreground mt-2">Gerencie sua rede de parceiros, comissões e pagamentos em um só lugar.</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-blue-100 font-medium uppercase tracking-wider text-xs">Total de Afiliados</CardDescription>
            <CardTitle className="text-4xl font-bold flex items-center gap-2">
              <Users className="h-8 w-8 opacity-80" />
              {isLoadingStats ? <Loader2 className="h-6 w-6 animate-spin" /> : stats?.totalAffiliates || 0}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <Users className="h-32 w-32" />
          </div>
        </Card>

        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-green-600 to-green-700 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-green-100 font-medium uppercase tracking-wider text-xs">Comissões Pagas</CardDescription>
            <CardTitle className="text-3xl font-bold flex items-center gap-2">
              <TrendingUp className="h-8 w-8 opacity-80" />
              {isLoadingStats ? <Loader2 className="h-6 w-6 animate-spin" /> : formatPrice(stats?.totalCommissions || 0)}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <TrendingUp className="h-32 w-32" />
          </div>
        </Card>

        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-amber-100 font-medium uppercase tracking-wider text-xs">Saques Pendentes</CardDescription>
            <CardTitle className="text-3xl font-bold flex items-center gap-2">
              <Wallet className="h-8 w-8 opacity-80" />
              {isLoadingStats ? <Loader2 className="h-6 w-6 animate-spin" /> : stats?.pendingWithdrawals || 0}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <Wallet className="h-32 w-32" />
          </div>
        </Card>

        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-purple-600 to-purple-700 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-purple-100 font-medium uppercase tracking-wider text-xs">Valor Pendente</CardDescription>
            <CardTitle className="text-3xl font-bold flex items-center gap-2">
              <DollarSign className="h-8 w-8 opacity-80" />
              {isLoadingWithdrawals ? <Loader2 className="h-6 w-6 animate-spin" /> : formatPrice(totalPendingAmount)}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <DollarSign className="h-32 w-32" />
          </div>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <TabsList className="grid w-full md:w-auto grid-cols-2">
            <TabsTrigger value="withdrawals" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Solicitações de Saque
            </TabsTrigger>
            <TabsTrigger value="affiliates" className="flex items-center gap-2">
              <Users className="h-4 w-4" /> Afiliados
            </TabsTrigger>
          </TabsList>
          
          {activeTab === "affiliates" && (
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Buscar por nome, código ou email..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
        </div>

        <TabsContent value="withdrawals" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-green-700 dark:text-green-300 font-medium">Saques Completados</CardDescription>
                <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatPrice(totalCompletedAmount)}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950 dark:to-amber-900 border-amber-200 dark:border-amber-800">
              <CardHeader className="pb-2">
                <CardDescription className="text-amber-700 dark:text-amber-300 font-medium">Saques Aguardando Aprovação</CardDescription>
                <CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {formatPrice(totalPendingAmount)}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card className="shadow-md border-muted">
            <CardHeader>
              <CardTitle>Solicitações de Saque</CardTitle>
              <CardDescription>Aprove ou rejeite os pedidos de retirada de saldo dos afiliados.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingWithdrawals ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
              ) : withdrawals && withdrawals.length > 0 ? (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Detalhes de Pagamento</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals.map((w) => (
                        <TableRow key={w.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {new Date(w.createdAt).toLocaleDateString("pt-AO")}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono">#{w.affiliateId}</Badge>
                          </TableCell>
                          <TableCell className="font-bold text-green-600">{formatPrice(w.amount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="capitalize">{w.paymentMethod}</Badge>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-xs" title={w.paymentDetails}>
                            {w.paymentDetails}
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              w.status === 'completed' ? 'bg-green-500 hover:bg-green-600' :
                              w.status === 'pending' ? 'bg-amber-500 hover:bg-amber-600' :
                              'bg-destructive hover:bg-destructive/90'
                            }>
                              {w.status === 'completed' ? 'Concluído' : w.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {w.status === 'pending' && (
                              <div className="flex justify-end gap-2">
                                <Button 
                                  size="sm" 
                                  variant="default" 
                                  className="bg-green-600 hover:bg-green-700 h-8 w-8 p-0" 
                                  onClick={() => handleUpdateStatus(w.id, 'completed')}
                                  title="Aprovar Pagamento"
                                  disabled={approveMutation.isPending}
                                >
                                  {approveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive" 
                                  className="h-8 w-8 p-0" 
                                  onClick={() => handleUpdateStatus(w.id, 'rejected')}
                                  title="Rejeitar Pedido"
                                  disabled={approveMutation.isPending}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex justify-center py-12">
                  <p className="text-muted-foreground">Nenhuma solicitação de saque encontrada.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="affiliates" className="space-y-4">
          <Card className="shadow-md border-muted">
            <CardHeader>
              <CardTitle>Lista de Afiliados</CardTitle>
              <CardDescription>Visualize o desempenho e saldo atual de todos os seus parceiros. Clique no código para copiar.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAffiliates ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
              ) : filteredAffiliates && filteredAffiliates.length > 0 ? (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Código</TableHead>
                        <TableHead>Saldo Atual</TableHead>
                        <TableHead>Comissões</TableHead>
                        <TableHead>Membro desde</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAffiliates.map((a) => (
                        <TableRow key={a.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-bold">{a.name || `${a.firstName} ${a.lastName}`}</span>
                              <span className="text-xs text-muted-foreground">{a.email}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="font-mono tracking-tighter cursor-pointer hover:bg-secondary/80 transition-colors" onClick={() => handleCopyCode(a.affiliateCode || '')}>
                                {a.affiliateCode}
                              </Badge>
                              <button 
                                onClick={() => handleCopyCode(a.affiliateCode || '')}
                                className="p-1 hover:bg-muted rounded transition-colors"
                                title="Copiar código"
                              >
                                <Copy className="h-3 w-3 text-muted-foreground" />
                              </button>
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-primary">
                            {formatPrice(a.affiliateBalance || 0)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800">
                                {a.points || 0} comissões
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(a.createdAt).toLocaleDateString("pt-AO")}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 gap-1 text-xs"
                              onClick={() => setSelectedAffiliate(a)}
                            >
                              Ver Detalhes <ArrowUpRight className="h-3 w-3" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex justify-center py-12">
                  <p className="text-muted-foreground">
                    {searchTerm ? "Nenhum afiliado encontrado com estes critérios." : "Nenhum afiliado registrado ainda."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Affiliate Details Modal */}
      <Dialog open={!!selectedAffiliate} onOpenChange={(open) => !open && setSelectedAffiliate(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do Afiliado</DialogTitle>
            <DialogDescription>
              Informações completas e histórico de comissões
            </DialogDescription>
          </DialogHeader>
          {selectedAffiliate && (
            <div className="space-y-6">
              {/* Affiliate Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Nome</p>
                  <p className="font-bold">{selectedAffiliate.name || `${selectedAffiliate.firstName} ${selectedAffiliate.lastName}`}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-mono text-sm">{selectedAffiliate.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Código de Afiliado</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="font-mono">{selectedAffiliate.affiliateCode}</Badge>
                    <button 
                      onClick={() => handleCopyCode(selectedAffiliate.affiliateCode || '')}
                      className="p-1 hover:bg-muted rounded transition-colors"
                      title="Copiar código"
                    >
                      <Copy className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Membro desde</p>
                  <p className="font-medium">{new Date(selectedAffiliate.createdAt).toLocaleDateString("pt-AO")}</p>
                </div>
              </div>

              {/* Balance Info */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-blue-700 dark:text-blue-300">Saldo Atual</CardDescription>
                    <CardTitle className="text-2xl text-blue-600 dark:text-blue-400">
                      {formatPrice(selectedAffiliate.affiliateBalance || 0)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-green-700 dark:text-green-300">Comissões</CardDescription>
                    <CardTitle className="text-2xl text-green-600 dark:text-green-400">
                      {selectedAffiliate.points || 0}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-purple-700 dark:text-purple-300">Telefone</CardDescription>
                    <CardTitle className="text-sm text-purple-600 dark:text-purple-400 font-mono">
                      {selectedAffiliate.phone || "N/A"}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
