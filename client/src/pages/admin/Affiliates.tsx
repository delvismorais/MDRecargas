import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { toast } from "sonner";
import { Loader2, Check, X, Users, TrendingUp, Wallet, ArrowUpRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminAffiliates() {
  const [activeTab, setActiveTab] = useState("withdrawals");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: stats, isLoading: isLoadingStats } = trpc.adminAffiliates.getStats.useQuery();
  const { data: withdrawals, isLoading: isLoadingWithdrawals, refetch: refetchWithdrawals } = trpc.adminAffiliates.listWithdrawals.useQuery();
  const { data: affiliates, isLoading: isLoadingAffiliates } = trpc.adminAffiliates.listAffiliates.useQuery();

  const approveMutation = trpc.adminAffiliates.updateWithdrawalStatus.useMutation({
    onSuccess: () => {
      toast.success("Saque atualizado com sucesso!");
      refetchWithdrawals();
    }
  });

  const handleUpdateStatus = async (id: number, status: 'completed' | 'rejected') => {
    try {
      await approveMutation.mutateAsync({ id, status });
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const filteredAffiliates = affiliates?.filter(a => 
    a.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.affiliateCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto py-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Sistema de Afiliados</h1>
          <p className="text-muted-foreground mt-2">Gerencie sua rede de parceiros, comissões e pagamentos em um só lugar.</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-blue-100 font-medium uppercase tracking-wider text-xs">Total de Afiliados</CardDescription>
            <CardTitle className="text-4xl font-bold flex items-center gap-2">
              <Users className="h-8 w-8 opacity-80" />
              {isLoadingStats ? <Loader2 className="h-6 w-6 animate-spin" /> : stats?.totalAffiliates}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <Users className="h-32 w-32" />
          </div>
        </Card>

        <Card className="relative overflow-hidden border-none shadow-lg bg-gradient-to-br from-green-600 to-green-700 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="text-green-100 font-medium uppercase tracking-wider text-xs">Comissões Pagas</CardDescription>
            <CardTitle className="text-4xl font-bold flex items-center gap-2">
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
            <CardTitle className="text-4xl font-bold flex items-center gap-2">
              <Wallet className="h-8 w-8 opacity-80" />
              {isLoadingStats ? <Loader2 className="h-6 w-6 animate-spin" /> : stats?.pendingWithdrawals}
            </CardTitle>
          </CardHeader>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
            <Wallet className="h-32 w-32" />
          </div>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList className="grid w-[400px] grid-cols-2">
            <TabsTrigger value="withdrawals" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Solicitações
            </TabsTrigger>
            <TabsTrigger value="affiliates" className="flex items-center gap-2">
              <Users className="h-4 w-4" /> Afiliados
            </TabsTrigger>
          </TabsList>
          
          {activeTab === "affiliates" && (
            <div className="relative w-72">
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
          <Card className="shadow-md border-muted">
            <CardHeader>
              <CardTitle>Solicitações de Saque</CardTitle>
              <CardDescription>Aprove ou rejeite os pedidos de retirada de saldo dos afiliados.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingWithdrawals ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>ID Afiliado</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Detalhes de Pagamento</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals?.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                            Nenhuma solicitação encontrada.
                          </TableCell>
                        </TableRow>
                      ) : (
                        withdrawals?.map((w) => (
                          <TableRow key={w.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="font-medium">{new Date(w.createdAt).toLocaleDateString("pt-AO")}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono">#{w.affiliateId}</Badge>
                            </TableCell>
                            <TableCell className="font-bold text-green-600">{formatPrice(w.amount)}</TableCell>
                            <TableCell>
                              <span className="capitalize">{w.paymentMethod}</span>
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate" title={w.paymentDetails}>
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
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive" 
                                    className="h-8 w-8 p-0" 
                                    onClick={() => handleUpdateStatus(w.id, 'rejected')}
                                    title="Rejeitar Pedido"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="affiliates" className="space-y-4">
          <Card className="shadow-md border-muted">
            <CardHeader>
              <CardTitle>Lista de Afiliados</CardTitle>
              <CardDescription>Visualize o desempenho e saldo atual de todos os seus parceiros.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAffiliates ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Código</TableHead>
                        <TableHead>Saldo Atual</TableHead>
                        <TableHead>Total de Pontos</TableHead>
                        <TableHead>Membro desde</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAffiliates?.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                            Nenhum afiliado encontrado com estes critérios.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredAffiliates?.map((a) => (
                          <TableRow key={a.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-bold">{a.name || `${a.firstName} ${a.lastName}`}</span>
                                <span className="text-xs text-muted-foreground">{a.email}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="font-mono tracking-tighter">
                                {a.affiliateCode}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-bold text-primary">
                              {formatPrice(a.affiliateBalance || 0)}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                  {a.points || 0} pts
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {new Date(a.createdAt).toLocaleDateString("pt-AO")}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" className="h-8 gap-1">
                                Ver Detalhes <ArrowUpRight className="h-3 w-3" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
