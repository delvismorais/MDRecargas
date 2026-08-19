import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, MessageCircle, ChevronDown, ChevronUp, Reply, X, ThumbsUp, Heart, Laugh, AlertCircle, Frown } from "lucide-react";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

interface BlogCommentsProps {
  postId: number;
}

interface ReplyFormState {
  commentId: number | null;
  name: string;
  email: string;
  content: string;
}

interface ReactionCounts {
  like: number;
  love: number;
  haha: number;
  wow: number;
  sad: number;
}

const REACTIONS = [
  { type: "like", emoji: "👍", label: "Gostei" },
  { type: "love", emoji: "❤️", label: "Amei" },
  { type: "haha", emoji: "😂", label: "Haha" },
  { type: "wow", emoji: "😮", label: "Uau" },
  { type: "sad", emoji: "😢", label: "Triste" },
];

export default function BlogComments({ postId }: BlogCommentsProps) {
  const { user, isAuthenticated } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<number>>(new Set());
  const [replyForm, setReplyForm] = useState<ReplyFormState>({
    commentId: null,
    name: "",
    email: "",
    content: "",
  });
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [commentReactions, setCommentReactions] = useState<{ [key: number]: ReactionCounts }>({});
  const [replyReactions, setReplyReactions] = useState<{ [key: number]: ReactionCounts }>({});

  useEffect(() => {
    if (!user) return;
    const displayName = user.creatorName || user.name || [user.firstName, user.lastName].filter(Boolean).join(" ");
    setName((current) => current || displayName || "");
    setEmail((current) => current || user.email || "");
    setReplyForm((current) => ({ ...current, name: current.name || displayName || "", email: current.email || user.email || "" }));
  }, [user]);

  // Query para listar comentários aprovados
  const commentsQuery = trpc.blog.listComments.useQuery(postId);

  // Mutation para criar novo comentário
  const createCommentMutation = trpc.blog.createComment.useMutation({
    onSuccess: () => {
      toast.success("Comentário publicado com sucesso!");
      setName(isAuthenticated ? (user?.creatorName || user?.name || "") : "");
      setEmail(isAuthenticated ? (user?.email || "") : "");
      setContent("");
      // Recarregar comentários
      commentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível enviar o comentário."));
    },
  });

  // Mutation para criar resposta
  const createReplyMutation = trpc.blog.createReply.useMutation({
    onSuccess: () => {
      toast.success("Resposta enviada para aprovação!");
      setReplyForm({
        commentId: null,
        name: isAuthenticated ? (user?.creatorName || user?.name || "") : "",
        email: isAuthenticated ? (user?.email || "") : "",
        content: "",
      });
      // Recarregar comentários
      commentsQuery.refetch();
    },
    onError: (error) => {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível enviar a resposta."));
    },
  });

  // Mutation para adicionar reação
  const addReactionMutation = trpc.blog.addReaction.useMutation({
    onSuccess: () => {
      // Recarregar reações
      commentsQuery.refetch();
    },
    onError: (error) => {
      toast.error("Erro ao adicionar reação");
    },
  });

  // Query para obter reações
  const getReactionsQuery = trpc.blog.getReactions.useQuery({ commentId: 0, replyId: 0 }, { enabled: false });

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !content.trim()) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Email inválido");
      return;
    }

    setIsSubmitting(true);
    try {
      await createCommentMutation.mutateAsync({
        postId,
        authorName: name,
        authorEmail: email,
        content,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!replyForm.name.trim() || !replyForm.email.trim() || !replyForm.content.trim()) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(replyForm.email)) {
      toast.error("Email inválido");
      return;
    }

    setIsSubmittingReply(true);
    try {
      await createReplyMutation.mutateAsync({
        commentId: replyForm.commentId!,
        authorName: replyForm.name,
        authorEmail: replyForm.email,
        content: replyForm.content,
      });
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const toggleReplyForm = (commentId: number) => {
    if (replyForm.commentId === commentId) {
      // Fechar formulário
      setReplyForm({
        commentId: null,
        name: isAuthenticated ? (user?.creatorName || user?.name || "") : "",
        email: isAuthenticated ? (user?.email || "") : "",
        content: "",
      });
    } else {
      // Abrir formulário
      setReplyForm({
        commentId,
        name: isAuthenticated ? (user?.creatorName || user?.name || "") : "",
        email: isAuthenticated ? (user?.email || "") : "",
        content: "",
      });
    }
  };

  const handleAddReaction = async (commentId: number | null, replyId: number | null, reactionType: string) => {
    try {
      console.log("Adding reaction:", { commentId, replyId, reactionType });
      await addReactionMutation.mutateAsync({
        commentId: commentId || undefined,
        replyId: replyId || undefined,
        reactionType: reactionType as "like" | "love" | "haha" | "wow" | "sad",
      });
      console.log("Reaction added successfully!");
      toast.success("Reação adicionada!");
      commentsQuery.refetch();
    } catch (error) {
      console.error("Error adding reaction:", error);
      toast.error("Erro ao adicionar reação");
    }
  };

  const ReactionButtons = ({ commentId, replyId }: { commentId?: number; replyId?: number }) => (
    <div className="flex gap-1 mt-3 flex-wrap">
      {REACTIONS.map((reaction) => (
        <Button
          key={reaction.type}
          variant="ghost"
          size="sm"
          onClick={() => handleAddReaction(commentId || null, replyId || null, reaction.type)}
          className="text-sm hover:bg-gray-100"
          title={reaction.label}
        >
          <span className="text-lg">{reaction.emoji}</span>
        </Button>
      ))}
    </div>
  );

  return (
    <div className="space-y-8 mt-12">
      {/* Seção de Comentários */}
      <div>
        <div className="flex items-center gap-2 mb-6">
          <MessageCircle className="h-6 w-6" />
          <h2 className="text-2xl font-bold">Comentários</h2>
          <Badge variant="secondary">
            {commentsQuery.data?.length || 0}
          </Badge>
        </div>

        {/* Formulário de Novo Comentário */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Deixe um Comentário</CardTitle>
            <p className="text-sm text-gray-600 mt-1">
              Compartilhe sua opinião sobre este artigo.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitComment} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Nome *
                  </label>
                  <Input
                    type="text"
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isSubmitting || isAuthenticated}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Email *
                  </label>
                  <Input
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting || isAuthenticated}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Comentário *
                </label>
                <Textarea
                  placeholder="Deixe seu comentário aqui..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  disabled={isSubmitting}
                  rows={4}
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || createCommentMutation.isPending}
                className="gap-2"
              >
                {isSubmitting || createCommentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Enviar Comentário
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Lista de Comentários Aprovados */}
        {commentsQuery.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : commentsQuery.data && commentsQuery.data.length > 0 ? (
          <div className="space-y-4">
            {commentsQuery.data.map((comment) => {
              const isExpanded = expandedComments.has(comment.id);
              const isReplyFormOpen = replyForm.commentId === comment.id;
              return (
                <Card key={comment.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold">{comment.authorName}</p>
                      </div>
                      <Badge variant="outline" className="bg-green-50">
                        Aprovado
                      </Badge>
                    </div>
                    <p className="text-gray-700 leading-relaxed">
                      {comment.content}
                    </p>
                    <p className="text-xs text-gray-500 mt-3">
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

                    {/* Botões de Reação */}
                    <ReactionButtons commentId={comment.id} />

                    {/* Botão para responder */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleReplyForm(comment.id)}
                      className="mt-4 text-blue-600 hover:text-blue-700 gap-2"
                    >
                      <Reply className="h-4 w-4" />
                      Responder
                    </Button>

                    {/* Formulário de Resposta */}
                    {isReplyFormOpen && (
                      <div className="mt-4 p-4 bg-blue-50 rounded border border-blue-200">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-sm">Responder a {comment.authorName}</h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleReplyForm(comment.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <form onSubmit={handleSubmitReply} className="space-y-3">
                          <div className="grid md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium mb-1">
                                Nome *
                              </label>
                              <Input
                                type="text"
                                placeholder="Seu nome"
                                value={replyForm.name}
                                onChange={(e) =>
                                  setReplyForm({ ...replyForm, name: e.target.value })
                                }
                                disabled={isSubmittingReply || isAuthenticated}
                                className="text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium mb-1">
                                Email *
                              </label>
                              <Input
                                type="email"
                                placeholder="seu@email.com"
                                value={replyForm.email}
                                onChange={(e) =>
                                  setReplyForm({ ...replyForm, email: e.target.value })
                                }
                                disabled={isSubmittingReply || isAuthenticated}
                                className="text-sm"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium mb-1">
                              Resposta *
                            </label>
                            <Textarea
                              placeholder="Deixe sua resposta aqui..."
                              value={replyForm.content}
                              onChange={(e) =>
                                setReplyForm({ ...replyForm, content: e.target.value })
                              }
                              disabled={isSubmittingReply}
                              rows={3}
                              className="text-sm"
                            />
                          </div>

                          <div className="flex gap-2">
                            <Button
                              type="submit"
                              disabled={isSubmittingReply || createReplyMutation.isPending}
                              size="sm"
                              className="gap-2"
                            >
                              {isSubmittingReply || createReplyMutation.isPending ? (
                                <>
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Enviando...
                                </>
                              ) : (
                                <>
                                  <Send className="h-3 w-3" />
                                  Enviar Resposta
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => toggleReplyForm(comment.id)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Botão para expandir respostas */}
                    {comment.replies && comment.replies.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const newSet = new Set(expandedComments);
                          if (newSet.has(comment.id)) {
                            newSet.delete(comment.id);
                          } else {
                            newSet.add(comment.id);
                          }
                          setExpandedComments(newSet);
                        }}
                        className="mt-4 text-blue-600 hover:text-blue-700"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-4 w-4 mr-2" />
                            Ocultar {comment.replies.length} resposta{comment.replies.length > 1 ? "s" : ""}
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4 mr-2" />
                            Ver {comment.replies.length} resposta{comment.replies.length > 1 ? "s" : ""}
                          </>
                        )}
                      </Button>
                    )}

                    {/* Respostas */}
                    {isExpanded && comment.replies && comment.replies.length > 0 && (
                      <div className="mt-4 space-y-3 border-t pt-4">
                        {comment.replies.map((reply: any) => (
                          <div key={reply.id} className="bg-gray-50 p-3 rounded border-l-4 border-blue-500">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold text-blue-700">{reply.authorName}</p>
                                <p className="text-xs text-gray-600">{reply.authorEmail}</p>
                              </div>
                              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                Resposta
                              </Badge>
                            </div>
                            <p className="text-gray-700 mt-2">{reply.content}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {reply.createdAt
                                ? new Date(reply.createdAt).toLocaleDateString("pt-BR", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "Data desconhecida"}
                            </p>

                            {/* Botões de Reação para Respostas */}
                            <ReactionButtons replyId={reply.id} />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-8 text-center">
              <MessageCircle className="h-8 w-8 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">
                Nenhum comentário ainda. Seja o primeiro a comentar!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
