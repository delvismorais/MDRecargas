import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";
import { POINT_VALUE_CENTS } from "@shared/const";
import { toast } from "sonner";
import { Eye, Loader2, Trash2, AlertTriangle, ExternalLink, FileCheck, Search, SlidersHorizontal } from "lucide-react";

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

export default function AdminOrders() {
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [benefitFilter, setBenefitFilter] = useState("all");
  const [proofPreview, setProofPreview] = useState<{ url: string; mimeType: string; fileName: string; orderNumber: string } | null>(null);

  const { data: orders, isLoading, refetch } = trpc.admin.orders.list.useQuery();
  const selectedOrderDetailsQuery = trpc.orders.getByNumber.useQuery(selectedOrder?.orderNumber || "", {
    enabled: Boolean(selectedOrder?.orderNumber),
    retry: false,
  });
  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return (orders || []).filter((order) => {
      const matchesSearch = !normalizedSearch || [order.orderNumber, order.customerName, order.customerPhone, order.customerEmail].filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedSearch));
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const hasBenefits = (order.pointsUsed || 0) > 0 || (order.affiliateBalanceUsed || 0) > 0;
      const matchesBenefits = benefitFilter === "all"
        || (benefitFilter === "benefits" && hasBenefits)
        || (benefitFilter === "auto-paid" && order.totalAmount === 0 && hasBenefits && ["paid", "completed"].includes(order.status))
        || (benefitFilter === "proof" && Boolean(order.proofUrl))
        || (benefitFilter === "without-proof" && !order.proofUrl && order.status === "pending");
      return matchesSearch && matchesStatus && matchesBenefits;
    });
  }, [orders, searchQuery, statusFilter, benefitFilter]);
  const updateStatusMutation = trpc.admin.orders.updateStatus.useMutation();
  const deleteOrderMutation = trpc.admin.orders.delete.useMutation();
  const deleteAllOrdersMutation = trpc.admin.orders.deleteAll.useMutation();

  const handleDeleteOrder = async (orderId: number) => {
    if (!confirm("Tem certeza que deseja excluir este pedido? Esta ação não pode ser desfeita.")) {
      return;
    }

    try {
      await deleteOrderMutation.mutateAsync(orderId);
      toast.success("Pedido excluído com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao excluir pedido");
    }
  };

  const handleDeleteAllOrders = async () => {
    const confirmed = confirm(
      "⚠️ ATENÇÃO: Esta ação irá apagar TODOS os pedidos e itens do histórico permanentemente.\n\nEsta ação NÃO pode ser desfeita.\n\nTem certeza que deseja continuar?"
    );
    if (!confirmed) return;

    const doubleConfirm = confirm(
      "Confirmação final: Apagar TODO o histórico de pedidos?\n\nClique em OK para confirmar."
    );
    if (!doubleConfirm) return;

    setIsDeletingAll(true);
    try {
      await deleteAllOrdersMutation.mutateAsync();
      toast.success("Histórico de pedidos limpo com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao limpar histórico de pedidos");
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !newStatus) return;

    setIsUpdating(true);
    try {
      await updateStatusMutation.mutateAsync({
        orderId: selectedOrder.id,
        status: newStatus as any,
        adminNotes: adminNotes || undefined,
      });

      toast.success("Status atualizado com sucesso!");
      refetch();
      setSelectedOrder(null);
      setNewStatus("");
      setAdminNotes("");
    } catch (error) {
      toast.error("Erro ao atualizar status");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Gerenciar Pedidos</h1>
          <p className="text-muted-foreground">
            Visualize e gerencie todos os pedidos
          </p>
        </div>
        <Button
          variant="destructive"
          onClick={handleDeleteAllOrders}
          disabled={isDeletingAll || isLoading || !orders || orders.length === 0}
          className="gap-2"
        >
          {isDeletingAll ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
          Limpar Todo o Histórico
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /> Todos os Pedidos <span className="text-sm font-normal text-muted-foreground">({filteredOrders.length}{orders?.length && filteredOrders.length !== orders.length ? ` de ${orders.length}` : ""})</span></CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : orders && orders.length > 0 ? (
            <div>
              <div className="mb-5 grid gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-[1fr_190px_220px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Pesquisar pedido, cliente ou telefone" className="pl-9 bg-background" />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-background"><SelectValue placeholder="Estado" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os estados</SelectItem>
                    <SelectItem value="pending">Pendentes</SelectItem>
                    <SelectItem value="paid">Pagos</SelectItem>
                    <SelectItem value="processing">Em processamento</SelectItem>
                    <SelectItem value="completed">Concluídos</SelectItem>
                    <SelectItem value="cancelled">Cancelados</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={benefitFilter} onValueChange={setBenefitFilter}>
                  <SelectTrigger className="bg-background"><SelectValue placeholder="Benefícios" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os pedidos</SelectItem>
                    <SelectItem value="benefits">Usaram pontos/saldo</SelectItem>
                    <SelectItem value="auto-paid">Pagos integralmente com benefícios</SelectItem>
                    <SelectItem value="proof">Com comprovativo</SelectItem>
                    <SelectItem value="without-proof">Pendentes sem comprovativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {filteredOrders.length > 0 ? <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-bold text-lg">{order.orderNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString("pt-AO")}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      {order.proofUrl && <Badge className="bg-emerald-600"><FileCheck className="mr-1 h-3 w-3" /> Comprovativo</Badge>}
                      {order.pointsUsed > 0 && <Badge className="bg-amber-500 text-black">Pontos: {order.pointsUsed} (-{formatPrice(order.pointsUsed * POINT_VALUE_CENTS)})</Badge>}
                      {order.affiliateBalanceUsed > 0 && <Badge className="bg-violet-600">Saldo afiliado: -{formatPrice(order.affiliateBalanceUsed)}</Badge>}
                      {order.status === "paid" && order.totalAmount === 0 && (order.pointsUsed > 0 || order.affiliateBalanceUsed > 0) && <Badge className="bg-emerald-600">Pago com benefícios</Badge>}
                      <Badge className={statusColors[order.status]}>
                        {statusLabels[order.status]}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm font-medium">Cliente</p>
                      <p className="text-sm text-muted-foreground">{order.customerName}</p>
                      <p className="text-sm text-muted-foreground">{order.customerPhone}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Itens do Pedido</p>
                      <p className="text-sm text-muted-foreground">Veja detalhes abaixo</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Valor Total</p>
                      <p className="text-lg font-bold text-primary">{formatPrice(order.totalAmount)}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedOrder(order);
                            setNewStatus(order.status);
                            setAdminNotes((order as any).adminNotes || "");
                          }}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Ver Detalhes
                        </Button>
                      </DialogTrigger>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteOrder(order.id)}
                        disabled={deleteOrderMutation.isPending}
                      >
                        {deleteOrderMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        Excluir
                      </Button>
                      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:w-full">
                        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-14">
                          <DialogTitle>Detalhes do Pedido {order.orderNumber}</DialogTitle>
                        </DialogHeader>
                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <Label>Cliente</Label>
                              <p className="text-sm">{order.customerName}</p>
                              <p className="text-sm text-muted-foreground">{order.customerPhone}</p>
                              {order.customerEmail && (
                                <p className="text-sm text-muted-foreground">{order.customerEmail}</p>
                              )}
                            </div>
                            <div>
                              <Label>Método de Pagamento</Label>
                              <p className="text-sm capitalize">{order.paymentMethod}</p>
                              {order.paymentReference && <p className="mt-1 text-xs text-muted-foreground">Referência: {order.paymentReference}</p>}
                            </div>
                          </div>

                          {selectedOrderDetailsQuery.isLoading && selectedOrder && (
                            <div className="rounded-lg border border-dashed border-black/20 bg-black/[.025] p-4 text-sm text-muted-foreground">
                              A carregar os itens e contas do pedido…
                            </div>
                          )}

                          {selectedOrderDetailsQuery.data?.items?.length ? (
                            <div className="rounded-lg border border-[#f5b721]/50 bg-[#fff8e6] p-4">
                              <Label>Itens e contas de entrega</Label>
                              <div className="mt-3 space-y-2">
                                {selectedOrderDetailsQuery.data.items.map((item: any, index: number) => (
                                  <div key={item.id || index} className="border border-black/10 bg-white p-3">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="font-semibold">{item.productName}</p>
                                        <p className="text-xs uppercase tracking-[.08em] text-black/45">{item.gameName}</p>
                                      </div>
                                      <p className="shrink-0 text-xs font-bold text-black/55">Qtd: {item.quantity}</p>
                                    </div>
                                    {item.playerId ? (
                                      <p className="mt-2 text-xs text-black/65">
                                        <span className="font-semibold">{getItemIdLabel(item.productSubtype, item.categoryType)}:</span> {getItemIdValue(item)}
                                      </p>
                                    ) : (
                                      <p className="mt-2 text-xs text-black/40">Sem ID de jogador informado.</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          {(order.pointsUsed > 0 || order.affiliateBalanceUsed > 0 || order.pointsAwarded > 0) && (
                            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                              <p className="font-semibold">Benefícios financeiros aplicados</p>
                              <div className="mt-2 grid gap-1 sm:grid-cols-3">
                                <span>Pontos usados: <strong>{order.pointsUsed || 0}</strong></span>
                                <span>Saldo afiliado: <strong>{formatPrice(order.affiliateBalanceUsed || 0)}</strong></span>
                                <span>Pontos ganhos: <strong>{order.pointsAwarded || 0}</strong></span>
                              </div>
                            </div>
                          )}

                          <div className="rounded-lg border border-dashed border-black/20 bg-black/[.025] p-4">
                            <Label className="flex items-center gap-2"><FileCheck className="h-4 w-4 text-[#ee3c2d]" /> Comprovativo de Pagamento</Label>
                            {order.proofUrl ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-black/10 bg-white p-3"><div className="min-w-0"><p className="truncate text-xs font-semibold text-foreground">{(order as any).proofFileName || "Arquivo enviado pelo cliente"}</p>{(order as any).proofUploadedAt && <p className="mt-1 text-xs text-muted-foreground">Enviado em {new Date((order as any).proofUploadedAt).toLocaleString("pt-AO")}</p>}</div><Button type="button" size="sm" variant="outline" className="shrink-0 gap-2" onClick={() => setProofPreview({ url: order.proofUrl, mimeType: String((order as any).proofMimeType || ""), fileName: (order as any).proofFileName || "Comprovativo", orderNumber: order.orderNumber })}><Eye className="h-4 w-4" /> Ver comprovativo</Button></div> : <p className="mt-2 text-sm text-muted-foreground">O cliente ainda não enviou comprovativo.</p>}
                          </div>

                          {order.notes && (
                            <div>
                              <Label>Observações do Cliente</Label>
                              <p className="text-sm text-muted-foreground">{order.notes}</p>
                            </div>
                          )}

                          <div>
                            <Label>Atualizar Status</Label>
                            <Select value={newStatus} onValueChange={setNewStatus}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pendente</SelectItem>
                                <SelectItem value="paid">Pago</SelectItem>
                                <SelectItem value="processing">Processando</SelectItem>
                                <SelectItem value="completed">Concluído</SelectItem>
                                <SelectItem value="cancelled">Cancelado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Notas do Admin</Label>
                            <Textarea
                              value={adminNotes}
                              onChange={(e) => setAdminNotes(e.target.value)}
                              placeholder="Adicione observações internas..."
                              rows={3}
                            />
                          </div>

                          <Button
                            onClick={handleUpdateStatus}
                            disabled={isUpdating}
                            className="w-full"
                          >
                            {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salvar Alterações
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))}
              </div> : <div className="rounded-lg border border-dashed py-10 text-center"><p className="font-semibold">Nenhum pedido corresponde aos filtros.</p><p className="mt-1 text-sm text-muted-foreground">Experimente pesquisar outro cliente ou limpar os filtros.</p></div>}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhum pedido encontrado
            </p>
          )}
        </CardContent>
      </Card>
      <Dialog open={Boolean(proofPreview)} onOpenChange={(open) => !open && setProofPreview(null)}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:w-full">
          <DialogHeader className="shrink-0 border-b px-5 py-4 pr-14">
            <DialogTitle>Comprovativo do pedido {proofPreview?.orderNumber}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto bg-black/[.04] p-3 sm:p-6">
            {proofPreview?.mimeType.startsWith("image/") ? (
              <div className="flex min-h-[220px] items-center justify-center rounded-md border bg-white p-2 sm:min-h-[360px]">
                <img src={proofPreview.url} alt={`Comprovativo do pedido ${proofPreview.orderNumber}`} className="max-h-[68dvh] w-full object-contain" />
              </div>
            ) : (
              <iframe title={`Pré-visualização de ${proofPreview?.fileName || "comprovativo"}`} src={proofPreview?.url} className="h-[68dvh] min-h-[300px] w-full rounded-md border bg-white" />
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-background px-5 py-3">
            <p className="max-w-[60%] truncate text-xs text-muted-foreground">{proofPreview?.fileName}</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setProofPreview(null)}>Fechar</Button>
              <Button asChild type="button" className="gap-2"><a href={proofPreview?.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /> Abrir arquivo</a></Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
