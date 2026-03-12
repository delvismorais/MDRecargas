import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Check, X, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

type CommentStatus = "pending" | "approved" | "all";

export default function AdminApproveComments() {
  const [status, setStatus] = useState<CommentStatus>("pending");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Query para obter comentários por status
  const commentsQuery = trpc.blog.getCommentsByStatus.useQuery({ status });

  // Mutations
  const approveMutation = trpc.blog.approveComment.useMutation({
    onSuccess: () => {
      toast.success("Comentário aprovado!");
      commentsQuery.refetch();
    },
    onError: () => {
      toast.error("Erro ao aprovar comentário");
    },
  });

  const deleteMutation = trpc.blog.deleteComment.useMutation({
    onSuccess: () => {
      toast.success("Comentário deletado!");
      commentsQuery.refetch();
    },
    onError: () => {
      toast.error("Erro ao deletar comentário");
    },
  });

  const approveBatchMutation = trpc.blog.approveCommentsBatch.useMutation({
    onSuccess: () => {
      toast.success(`${selectedIds.length} comentários aprovados!`);
      setSelectedIds([]);
      commentsQuery.refetch();
    },
    onError: () => {
      toast.error("Erro ao aprovar comentários em lote");
    },
  });

  const deleteBatchMutation = trpc.blog.deleteCommentsBatch.useMutation({
    onSuccess: () => {
      toast.success(`${selectedIds.length} comentários deletados!`);
      setSelectedIds([]);
      commentsQuery.refetch();
    },
    onError: () => {
      toast.error("Erro ao deletar comentários em lote");
    },
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === commentsQuery.data?.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(commentsQuery.data?.map(c => c.id) || []);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleApproveBatch = async () => {
    if (selectedIds.length === 0) {
      toast.error("Selecione comentários para aprovar");
      return;
    }
    setIsProcessing(true);
    try {
      await approveBatchMutation.mutateAsync({ ids: selectedIds });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteBatch = async () => {
    if (selectedIds.length === 0) {
      toast.error("Selecione comentários para deletar");
      return;
    }
    setIsProcessing(true);
    try {
      await deleteBatchMutation.mutateAsync({ ids: selectedIds });
    } finally {
      setIsProcessing(false);
    }
  };

  const comments = commentsQuery.data || [];
  const pendingCount = comments.filter(c => c.isApproved === 0).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerenciar Comentários</h1>
          <p className="text-gray-600 mt-2">
            {pendingCount} comentário{pendingCount !== 1 ? "s" : ""} aguardando aprovação
          </p>
        </div>

        {/* Filtros */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={status === "pending" ? "default" : "outline"}
                onClick={() => setStatus("pending")}
              >
                Pendentes
              </Button>
              <Button
                variant={status === "approved" ? "default" : "outline"}
                onClick={() => setStatus("approved")}
              >
                Aprovados
              </Button>
              <Button
                variant={status === "all" ? "default" : "outline"}
                onClick={() => setStatus("all")}
              >
                Todos
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Ações em Lote */}
        {selectedIds.length > 0 && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">
                  {selectedIds.length} comentário{selectedIds.length !== 1 ? "s" : ""} selecionado{selectedIds.length !== 1 ? "s" : ""}
                </span>
                <div className="flex gap-2">
                  <Button
                    onClick={handleApproveBatch}
                    disabled={isProcessing || approveBatchMutation.isPending}
                    className="gap-2 bg-green-600 hover:bg-green-700"
                  >
                    {approveBatchMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Aprovar Selecionados
                  </Button>
                  <Button
                    onClick={handleDeleteBatch}
                    disabled={isProcessing || deleteBatchMutation.isPending}
                    variant="destructive"
                    className="gap-2"
                  >
                    {deleteBatchMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                    Deletar Selecionados
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Lista de Comentários */}
        {commentsQuery.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : comments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-lg text-gray-600">
                {status === "pending"
                  ? "Nenhum comentário aguardando aprovação"
                  : status === "approved"
                  ? "Nenhum comentário aprovado"
                  : "Nenhum comentário encontrado"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Cabeçalho com Selecionar Todos */}
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg">
              <button
                onClick={toggleSelectAll}
                className="flex items-center justify-center w-5 h-5"
              >
                {selectedIds.length === comments.length ? (
                  <CheckSquare className="h-5 w-5 text-blue-600" />
                ) : (
                  <Square className="h-5 w-5 text-gray-400" />
                )}
              </button>
              <span className="text-sm font-medium">
                {selectedIds.length === comments.length
                  ? "Desselecionar Todos"
                  : "Selecionar Todos"}
              </span>
            </div>

            {/* Comentários */}
            {comments.map((comment) => (
              <Card
                key={comment.id}
                className={selectedIds.includes(comment.id) ? "bg-blue-50 border-blue-200" : ""}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => toggleSelect(comment.id)}
                      className="flex items-center justify-center w-5 h-5 mt-1"
                    >
                      {selectedIds.includes(comment.id) ? (
                        <CheckSquare className="h-5 w-5 text-blue-600" />
                      ) : (
                        <Square className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{comment.authorName}</CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        {comment.authorEmail}
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        {comment.createdAt
                          ? new Date(comment.createdAt).toLocaleDateString("pt-BR", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Data desconhecida"}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        comment.isApproved === 1
                          ? "bg-green-50 text-green-800"
                          : "bg-yellow-50 text-yellow-800"
                      }
                    >
                      {comment.isApproved === 1 ? "Aprovado" : "Pendente"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Comentário:</p>
                    <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                      {comment.content}
                    </p>
                  </div>

                  <div className="pt-4 border-t flex gap-2">
                    {comment.isApproved === 0 && (
                      <Button
                        onClick={() => approveMutation.mutate(comment.id)}
                        disabled={approveMutation.isPending}
                        className="gap-2 bg-green-600 hover:bg-green-700"
                      >
                        {approveMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                        Aprovar
                      </Button>
                    )}
                    <Button
                      onClick={() => deleteMutation.mutate(comment.id)}
                      disabled={deleteMutation.isPending}
                      variant="destructive"
                      className="gap-2"
                    >
                      {deleteMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <X className="h-4 w-4" />
                      )}
                      Deletar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
