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
import { 
  Loader2, Check, X, Users, TrendingUp, Wallet, 
  Search, DollarSign, Calendar, Copy, ExternalLink,
  ArrowUpRight, ShoppingBag, UserCheck, ShieldCheck
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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
    toast.success("Código copiado!");
  };

  const filteredAffiliates = affiliates?.filter(a => 
    a.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.affiliateCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPendingAmount = withdrawals?.reduce((sum, w) => w.status === 'pending' ? sum + w.amount : sum, 0) || 0;

  return (
    <div className="container mx-auto py-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Painel de Afiliados</h1>
          <p className="text-muted-foreground mt-1">Gerenciamento profissional de parceiros e pagamentos.</p>
        </div>
        <div className="flex gap-2">
           <Badge variant="outline" className="px-3 py-1 text-sm flex gap-2 items-center">
             <ShieldCheck className="h-4 w-4 text-primary" /> Modo Administrador
           </Badge>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-none shadow-sm bg-primary/5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardDescription className="font-medium text-xs uppercase tracking-wider">Afiliados</CardDescription>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingStats ? <Loader2 className="h-4 w-4 animate-spin" /> : stats?.totalAffiliates || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-green-500/5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardDescription className="font-medium text-xs uppercase tracking-wider">Vendas Totais</CardDescription>
            <ShoppingBag className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingStats ? <Loader2 className="h-4 w-4 animate-spin" /> : stats?.totalSales || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-blue-500/5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardDescription className="font-medium text-xs uppercase tracking-wider">Comissões Pagas</CardDescription>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingStats ? <Loader2 className="h-4 w-4 animate-spin" /> : formatPrice(stats?.totalCommissions || 0)}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-amber-500/5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardDescription className="font-medium text-xs uppercase tracking-wider">Saques Pendentes</CardDescription>
            <Wallet className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingStats ? <Loader2 className="h-4 w-4 animate-spin" /> : stats?.pendingWithdrawals || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-purple-500/5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardDescription className="font-medium text-xs uppercase tracking-wider">Saldo Retido</CardDescription>
            <DollarSign className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingStats ? <Loader2 className="h-4 w-4 animate-spin" /> : formatPrice(stats?.totalBalance || 0)}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <TabsList>
            <TabsTrigger value="withdrawals" className="flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4" /> Solicitações de Saque
            </TabsTrigger>
            <TabsTrigger value="affiliates" className="flex items-center gap-2">
              <UserCheck className="h-4 w-4" /> Gestão de Afiliados
            </TabsTrigger>
          </TabsList>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Pesquisar..." 
              className="pl-10 h-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <TabsContent value="withdrawals" className="space-y-4">
          <Card className="shadow-sm border-muted/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Pedidos de Retirada</CardTitle>
              <CardDescription>Aprove ou rejeite solicitações de pagamento dos afiliados.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingWithdrawals ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
              ) : withdrawals && withdrawals.length > 0 ? (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Método</TableHead>
                        <TableHead>Detalhes</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals.map((w: any) => (
                        <TableRow key={w.id} className="hover:bg-muted/10">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary/10 text-primary text-xs uppercase">
                                  {w.affiliateName?.[0] || 'A'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col">
                                <span className="font-medium text-sm">{w.affiliateName} {w.affiliateLastName}</span>
                                <span className="text-xs text-muted-foreground">{w.affiliateEmail}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(w.createdAt).toLocaleDateString("pt-AO")}
                          </TableCell>
                          <TableCell className="font-semibold text-sm">{formatPrice(w.amount)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-tight">
                              {w.paymentMethod}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate text-xs text-muted-foreground" title={w.paymentDetails}>
                            {w.paymentDetails}
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              w.status === 'completed' ? 'bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-200' :
                              w.status === 'pending' ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-200' :
                              'bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-200'
                            } variant="outline">
                              {w.status === 'completed' ? 'Pago' : w.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {w.status === 'pending' && (
                              <div className="flex justify-end gap-2">
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => handleUpdateStatus(w.id, 'completed')}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => handleUpdateStatus(w.id, 'rejected')}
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
                <div className="text-center py-12 border rounded-md border-dashed">
                  <Wallet className="h-10 w-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                  <p className="text-muted-foreground">Nenhuma solicitação de saque encontrada.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="affiliates" className="space-y-4">
          <Card className="shadow-sm border-muted/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Base de Afiliados</CardTitle>
              <CardDescription>Lista de todos os usuários que participam do programa de parceiros.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAffiliates ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
              ) : filteredAffiliates && filteredAffiliates.length > 0 ? (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow>
                        <TableHead>Parceiro</TableHead>
                        <TableHead>Código</TableHead>
                        <TableHead>Saldo Atual</TableHead>
                        <TableHead>Data de Adesão</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAffiliates.map((a: any) => (
                        <TableRow key={a.id} className="hover:bg-muted/10">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-blue-500/10 text-blue-600 text-xs uppercase">
                                  {a.firstName?.[0] || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col">
                                <span className="font-medium text-sm">{a.firstName} {a.lastName}</span>
                                <span className="text-xs text-muted-foreground">{a.email}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">{a.affiliateCode}</code>
                              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleCopyCode(a.affiliateCode)}>
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-sm text-green-600">
                            {formatPrice(a.affiliateBalance)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(a.createdAt).toLocaleDateString("pt-AO")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="gap-2 text-xs"
                              onClick={() => setSelectedAffiliate(a)}
                            >
                              <ExternalLink className="h-3.3 w-3" /> Detalhes
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12 border rounded-md border-dashed">
                  <Users className="h-10 w-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                  <p className="text-muted-foreground">Nenhum afiliado encontrado.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Affiliate Detail Dialog */}
      <Dialog open={!!selectedAffiliate} onOpenChange={() => setSelectedAffiliate(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Detalhes do Afiliado</DialogTitle>
            <DialogDescription>Informações completas do parceiro.</DialogDescription>
          </DialogHeader>
          {selectedAffiliate && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg">
                <Avatar className="h-16 w-16 border-2 border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl">
                    {selectedAffiliate.firstName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-lg">{selectedAffiliate.firstName} {selectedAffiliate.lastName}</h3>
                  <p className="text-sm text-muted-foreground">{selectedAffiliate.email}</p>
                  <Badge className="mt-2" variant="secondary">{selectedAffiliate.affiliateCode}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border rounded-md">
                  <p className="text-[10px] uppercase text-muted-foreground font-bold mb-1">Saldo Disponível</p>
                  <p className="text-lg font-bold text-green-600">{formatPrice(selectedAffiliate.affiliateBalance)}</p>
                </div>
                <div className="p-3 border rounded-md">
                  <p className="text-[10px] uppercase text-muted-foreground font-bold mb-1">Pontos Fidelidade</p>
                  <p className="text-lg font-bold">{selectedAffiliate.points || 0}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm border-b pb-2">
                  <span className="text-muted-foreground">Telefone:</span>
                  <span className="font-medium">{selectedAffiliate.phone || 'Não informado'}</span>
                </div>
                <div className="flex justify-between text-sm border-b pb-2">
                  <span className="text-muted-foreground">Membro desde:</span>
                  <span className="font-medium">{new Date(selectedAffiliate.createdAt).toLocaleDateString("pt-AO")}</span>
                </div>
                <div className="flex justify-between text-sm border-b pb-2">
                  <span className="text-muted-foreground">ID do Usuário:</span>
                  <span className="font-mono text-xs">#{selectedAffiliate.id}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setSelectedAffiliate(null)}>Fechar</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
