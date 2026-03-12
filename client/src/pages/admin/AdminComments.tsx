import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, MessageCircle, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function AdminComments() {
  const postsQuery = trpc.blog.list.useQuery();
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [newCommentAuthor, setNewCommentAuthor] = useState("");
  const [newCommentEmail, setNewCommentEmail] = useState("");
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<number>>(new Set());
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyAuthor, setReplyAuthor] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [replyContent, setReplyContent] = useState("");

  // Query para obter comentários do post selecionado
  const commentsQuery = trpc.blog.getComments.useQuery(
    { postId: selectedPostId || 0 },
    { enabled: !!selectedPostId }
  );

  // Query para obter todos os comentários (aprovados e pendentes)
  const allCommentsQuery = trpc.blog.getAllComments.useQuery();

  // Mutation para criar comentário aprovado
  const createCommentMutation = trpc.blog.createCommentAsAdmin.useMutation({
    onSuccess: () => {
      toast.success("Comentário criado e aprovado!");
      setNewCommentAuthor("");
      setNewCommentEmail("");
      setNewComment("");
      commentsQuery.refetch();
      allCommentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao criar comentário");
    },
  });

  // Mutation para deletar comentário
  const deleteCommentMutation = trpc.blog.deleteComment.useMutation({
    onSuccess: () => {
      toast.success("Comentário deletado!");
      commentsQuery.refetch();
      allCommentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao deletar comentário");
    },
  });

  // Mutation para criar resposta
  const createReplyMutation = trpc.blog.createReply.useMutation({
    onSuccess: () => {
      toast.success("Resposta criada!");
      setReplyAuthor("");
      setReplyEmail("");
      setReplyContent("");
      setReplyingTo(null);
      commentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao criar resposta");
    },
  });

  // Mutation para deletar resposta
  const deleteReplyMutation = trpc.blog.deleteReply.useMutation({
    onSuccess: () => {
      toast.success("Resposta deletada!");
      commentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao deletar resposta");
    },
  });

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPostId || !newCommentAuthor || !newCommentEmail || !newComment) {
      toast.error("Preencha todos os campos");
      return;
    }

    setIsSubmitting(true);
    try {
      await createCommentMutation.mutateAsync({
        postId: selectedPostId,
        authorName: newCommentAuthor,
        authorEmail: newCommentEmail,
        content: newComment,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateReply = async (commentId: number) => {
    if (!replyAuthor || !replyEmail || !replyContent) {
      toast.error("Preencha todos os campos da resposta");
      return;
    }

    await createReplyMutation.mutateAsync({
      commentId,
      authorName: replyAuthor,
      authorEmail: replyEmail,
      content: replyContent,
    });
  };

  const toggleCommentExpanded = (commentId: number) => {
    const newSet = new Set(expandedComments);
    if (newSet.has(commentId)) {
      newSet.delete(commentId);
    } else {
      newSet.add(commentId);
    }
    setExpandedComments(newSet);
  };

  if (postsQuery.isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerenciar Comentários</h1>
          <p className="text-gray-600 mt-2">
            Crie comentários aprovados e responda aos comentários dos usuários
          </p>
        </div>

        {/* Seleção de Post */}
        <Card>
          <CardHeader>
            <CardTitle>Selecionar Post</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              value={selectedPostId || ""}
              onChange={(e) => setSelectedPostId(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Selecione um post --</option>
              {postsQuery.data?.map((post: any) => (
                <option key={post.id} value={post.id}>
                  {post.title}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {selectedPostId && (
          <>
            {/* Criar Novo Comentário */}
            <Card>
              <CardHeader>
                <CardTitle>Criar Novo Comentário</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateComment} className="space-y-4">
                  <Input
                    placeholder="Nome do autor"
                    value={newCommentAuthor}
                    onChange={(e) => setNewCommentAuthor(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <Input
                    placeholder="Email do autor"
                    type="email"
                    value={newCommentEmail}
                    onChange={(e) => setNewCommentEmail(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <Textarea
                    placeholder="Conteúdo do comentário"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    disabled={isSubmitting}
                    rows={4}
                  />
                  <Button
                    type="submit"
                    disabled={isSubmitting || createCommentMutation.isPending}
                    className="w-full"
                  >
                    {isSubmitting || createCommentMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    Criar Comentário
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Lista de Comentários */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Comentários do Post</h2>
              {commentsQuery.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : commentsQuery.data && commentsQuery.data.length > 0 ? (
                commentsQuery.data.map((comment: any) => (
                  <Card key={comment.id}>
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        {/* Comentário Principal */}
                        <div className="border-l-4 border-blue-500 pl-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-bold">{comment.authorName}</p>
                              <p className="text-sm text-gray-600">{comment.authorEmail}</p>
                              <p className="mt-2 text-gray-800">{comment.content}</p>
                              <p className="text-xs text-gray-500 mt-2">
                                {new Date(comment.createdAt).toLocaleDateString("pt-BR")}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteCommentMutation.mutate(comment.id)}
                              disabled={deleteCommentMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </div>

                        {/* Botão Expandir/Recolher Respostas */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleCommentExpanded(comment.id)}
                          className="w-full"
                        >
                          {expandedComments.has(comment.id) ? (
                            <>
                              <ChevronUp className="h-4 w-4 mr-2" />
                              Ocultar Respostas
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-4 w-4 mr-2" />
                              Mostrar Respostas ({comment.replies?.length || 0})
                            </>
                          )}
                        </Button>

                        {/* Respostas */}
                        {expandedComments.has(comment.id) && (
                          <div className="space-y-4 bg-gray-50 p-4 rounded-md">
                            {comment.replies && comment.replies.length > 0 ? (
                              comment.replies.map((reply: any) => (
                                <div key={reply.id} className="border-l-4 border-green-500 pl-4 bg-white p-3 rounded">
                                  <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <p className="font-bold text-green-700">{reply.authorName}</p>
                                      <p className="text-sm text-gray-600">{reply.authorEmail}</p>
                                      <p className="mt-2 text-gray-800">{reply.content}</p>
                                      <p className="text-xs text-gray-500 mt-2">
                                        {new Date(reply.createdAt).toLocaleDateString("pt-BR")}
                                      </p>
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => deleteReplyMutation.mutate(reply.id)}
                                      disabled={deleteReplyMutation.isPending}
                                    >
                                      <Trash2 className="h-4 w-4 text-red-600" />
                                    </Button>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-gray-600 text-sm">Nenhuma resposta ainda</p>
                            )}

                            {/* Formulário de Resposta */}
                            {replyingTo === comment.id ? (
                              <div className="bg-white p-4 rounded border border-blue-300 space-y-3">
                                <Input
                                  placeholder="Seu nome"
                                  value={replyAuthor}
                                  onChange={(e) => setReplyAuthor(e.target.value)}
                                  disabled={createReplyMutation.isPending}
                                />
                                <Input
                                  placeholder="Seu email"
                                  type="email"
                                  value={replyEmail}
                                  onChange={(e) => setReplyEmail(e.target.value)}
                                  disabled={createReplyMutation.isPending}
                                />
                                <Textarea
                                  placeholder="Sua resposta"
                                  value={replyContent}
                                  onChange={(e) => setReplyContent(e.target.value)}
                                  disabled={createReplyMutation.isPending}
                                  rows={3}
                                />
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => handleCreateReply(comment.id)}
                                    disabled={createReplyMutation.isPending}
                                    className="flex-1"
                                  >
                                    {createReplyMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : (
                                      <MessageCircle className="h-4 w-4 mr-2" />
                                    )}
                                    Enviar Resposta
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setReplyingTo(null);
                                      setReplyAuthor("");
                                      setReplyEmail("");
                                      setReplyContent("");
                                    }}
                                    disabled={createReplyMutation.isPending}
                                  >
                                    Cancelar
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setReplyingTo(comment.id)}
                                className="w-full"
                              >
                                <MessageCircle className="h-4 w-4 mr-2" />
                                Responder
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-gray-600">Nenhum comentário neste post</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
