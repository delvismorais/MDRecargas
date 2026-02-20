import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { toast } from "sonner";
import { Loader2, Check, X } from "lucide-react";

export default function AdminAffiliates() {
  const { data: withdrawals, isLoading, refetch } = trpc.adminAffiliates.listWithdrawals.useQuery();
  const approveMutation = trpc.adminAffiliates.updateWithdrawalStatus.useMutation({
    onSuccess: () => {
      toast.success("Saque atualizado com sucesso!");
      refetch();
    }
  });

  const handleUpdateStatus = async (id: number, status: 'completed' | 'rejected') => {
    try {
      await approveMutation.mutateAsync({ id, status });
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Gerenciar Afiliados</h1>
        <p className="text-muted-foreground">Gerencie solicitações de saque e comissões</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Solicitações de Saque</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Afiliado</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>Detalhes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhuma solicitação pendente.
                    </TableCell>
                  </TableRow>
                ) : (
                  withdrawals?.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell>{new Date(w.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>{w.affiliateId}</TableCell>
                      <TableCell className="font-bold">{formatPrice(w.amount)}</TableCell>
                      <TableCell>{w.paymentMethod}</TableCell>
                      <TableCell className="max-w-xs truncate" title={w.paymentDetails}>
                        {w.paymentDetails}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                          w.status === 'completed' ? 'bg-green-100 text-green-700' :
                          w.status === 'pending' ? 'bg-blue-100 text-blue-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {w.status === 'completed' ? 'Concluído' : w.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {w.status === 'pending' && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-green-600" onClick={() => handleUpdateStatus(w.id, 'completed')}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline" className="text-red-600" onClick={() => handleUpdateStatus(w.id, 'rejected')}>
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
