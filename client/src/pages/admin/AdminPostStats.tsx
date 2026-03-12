import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Minus, Eye, Heart } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function AdminPostStats() {
  const postsQuery = trpc.blog.list.useQuery();
  const [editingViews, setEditingViews] = useState<Record<number, string>>({});
  const [editingLikes, setEditingLikes] = useState<Record<number, string>>({});

  // Mutations
  const setViewsMutation = trpc.blog.setViews.useMutation({
    onSuccess: () => {
      toast.success("Visualizações atualizadas!");
      postsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar visualizações");
    },
  });

  const setLikesMutation = trpc.blog.setLikes.useMutation({
    onSuccess: () => {
      toast.success("Likes atualizados!");
      postsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar likes");
    },
  });

  const handleViewsChange = (postId: number, value: string) => {
    setEditingViews(prev => ({
      ...prev,
      [postId]: value
    }));
  };

  const handleLikesChange = (postId: number, value: string) => {
    setEditingLikes(prev => ({
      ...prev,
      [postId]: value
    }));
  };

  const handleAddViews = (postId: number, currentViews: number) => {
    handleViewsChange(postId, String(currentViews + 1));
  };

  const handleRemoveViews = (postId: number, currentViews: number) => {
    handleViewsChange(postId, String(Math.max(0, currentViews - 1)));
  };

  const handleAddLikes = (postId: number, currentLikes: number) => {
    handleLikesChange(postId, String(currentLikes + 1));
  };

  const handleRemoveLikes = (postId: number, currentLikes: number) => {
    handleLikesChange(postId, String(Math.max(0, currentLikes - 1)));
  };

  const handleSaveViews = async (postId: number, post: any) => {
    const newViews = parseInt(editingViews[postId] || String(post.viewCount), 10);
    
    if (isNaN(newViews) || newViews < 0) {
      toast.error("Valor inválido para visualizações");
      return;
    }

    if (newViews === post.viewCount) {
      toast.info("Nenhuma alteração para salvar");
      return;
    }

    await setViewsMutation.mutateAsync({
      id: postId,
      viewCount: newViews,
    });

    setEditingViews(prev => {
      const newState = { ...prev };
      delete newState[postId];
      return newState;
    });
  };

  const handleSaveLikes = async (postId: number, post: any) => {
    const newLikes = parseInt(editingLikes[postId] || String(post.likeCount || 0), 10);
    
    if (isNaN(newLikes) || newLikes < 0) {
      toast.error("Valor inválido para likes");
      return;
    }

    if (newLikes === (post.likeCount || 0)) {
      toast.info("Nenhuma alteração para salvar");
      return;
    }

    await setLikesMutation.mutateAsync({
      id: postId,
      likeCount: newLikes,
    });

    setEditingLikes(prev => {
      const newState = { ...prev };
      delete newState[postId];
      return newState;
    });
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
          <h1 className="text-3xl font-bold">Gerenciar Estatísticas dos Posts</h1>
          <p className="text-gray-600 mt-2">
            Manipule visualizações e likes dos posts do blog
          </p>
        </div>

        {/* Resumo */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Eye className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600">Total de Visualizações</p>
                  <p className="text-2xl font-bold">
                    {postsQuery.data?.reduce((sum, post) => sum + (post.viewCount || 0), 0) || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Heart className="h-8 w-8 text-red-600" />
                <div>
                  <p className="text-sm text-gray-600">Total de Likes</p>
                  <p className="text-2xl font-bold">
                    {postsQuery.data?.reduce((sum, post) => sum + (post.likeCount || 0), 0) || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Posts */}
        <div className="space-y-4">
          {postsQuery.data && postsQuery.data.length > 0 ? (
            postsQuery.data.map((post: any) => (
              <Card key={post.id}>
                <CardContent className="pt-6">
                  <div className="grid md:grid-cols-5 gap-4">
                    {/* Informações do Post */}
                    <div className="md:col-span-1">
                      <h3 className="font-bold text-sm mb-2 line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-xs text-gray-600 mb-3">
                        {post.author}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {post.category || "Sem categoria"}
                      </Badge>
                    </div>

                    {/* Visualizações */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                        <Eye className="h-4 w-4 text-blue-600" />
                        Visualizações
                      </label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleRemoveViews(post.id, parseInt(editingViews[post.id] || String(post.viewCount), 10))
                          }
                          disabled={setViewsMutation.isPending}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          value={editingViews[post.id] ?? post.viewCount}
                          onChange={(e) =>
                            handleViewsChange(post.id, e.target.value)
                          }
                          className="text-center flex-1"
                          disabled={setViewsMutation.isPending}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleAddViews(post.id, parseInt(editingViews[post.id] || String(post.viewCount), 10))
                          }
                          disabled={setViewsMutation.isPending}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSaveViews(post.id, post)}
                          disabled={
                            setViewsMutation.isPending ||
                            (editingViews[post.id] === undefined ||
                              editingViews[post.id] === String(post.viewCount))
                          }
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {setViewsMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Salvar"
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Likes */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                        <Heart className="h-4 w-4 text-red-600" />
                        Likes
                      </label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleRemoveLikes(post.id, parseInt(editingLikes[post.id] || String(post.likeCount || 0), 10))
                          }
                          disabled={setLikesMutation.isPending}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          value={editingLikes[post.id] ?? (post.likeCount || 0)}
                          onChange={(e) =>
                            handleLikesChange(post.id, e.target.value)
                          }
                          className="text-center flex-1"
                          disabled={setLikesMutation.isPending}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleAddLikes(post.id, parseInt(editingLikes[post.id] || String(post.likeCount || 0), 10))
                          }
                          disabled={setLikesMutation.isPending}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSaveLikes(post.id, post)}
                          disabled={
                            setLikesMutation.isPending ||
                            (editingLikes[post.id] === undefined ||
                              editingLikes[post.id] === String(post.likeCount || 0))
                          }
                          className="bg-red-600 hover:bg-red-700"
                        >
                          {setLikesMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Salvar"
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-lg text-gray-600">
                  Nenhum post encontrado
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
