import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, X, Eye } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function AdminApprovePosts() {
  const postsQuery = trpc.blog.list.useQuery();
  const [selectedPost, setSelectedPost] = useState<number | null>(null);

  const pendingPosts = postsQuery.data?.filter((post) => post.isPublished === 0) || [];

  const handleApprove = async (postId: number) => {
    try {
      // Aqui você chamaria a mutation para aprovar o post
      toast.success("Post aprovado com sucesso!");
    } catch (error) {
      toast.error("Erro ao aprovar post");
    }
  };

  const handleReject = async (postId: number) => {
    try {
      // Aqui você chamaria a mutation para rejeitar o post
      toast.success("Post rejeitado com sucesso!");
    } catch (error) {
      toast.error("Erro ao rejeitar post");
    }
  };

  if (postsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Aprovar Posts</h1>
        <p className="text-gray-600 mt-2">
          {pendingPosts.length} post{pendingPosts.length !== 1 ? "s" : ""} aguardando aprovação
        </p>
      </div>

      {pendingPosts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg text-gray-600">Nenhum post aguardando aprovação</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pendingPosts.map((post) => (
            <Card key={post.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl">{post.title}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">
                      Por: <span className="font-medium">{post.author}</span>
                    </p>
                  </div>
                  <Badge variant="outline" className="bg-yellow-50">
                    Pendente
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {post.excerpt && (
                  <div>
                    <p className="text-sm font-medium mb-1">Resumo:</p>
                    <p className="text-sm text-gray-700">{post.excerpt}</p>
                  </div>
                )}

                {post.imageUrl && (
                  <div>
                    <p className="text-sm font-medium mb-2">Imagem:</p>
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      className="w-full max-w-xs h-auto rounded-lg"
                    />
                  </div>
                )}



                <div className="pt-4 border-t flex gap-2">
                  <Button
                    onClick={() => handleApprove(post.id)}
                    className="gap-2 bg-green-600 hover:bg-green-700"
                  >
                    <Check className="h-4 w-4" />
                    Aprovar
                  </Button>
                  <Button
                    onClick={() => handleReject(post.id)}
                    variant="destructive"
                    className="gap-2"
                  >
                    <X className="h-4 w-4" />
                    Rejeitar
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 ml-auto"
                    onClick={() => setSelectedPost(post.id)}
                  >
                    <Eye className="h-4 w-4" />
                    Ver Completo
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
