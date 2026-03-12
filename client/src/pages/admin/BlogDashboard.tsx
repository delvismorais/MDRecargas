import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, Eye, Heart, MessageSquare, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function BlogDashboard() {
  const postsQuery = trpc.blog.list.useQuery();

  if (postsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const posts = postsQuery.data || [];
  const totalViews = posts.reduce((sum, post) => sum + (post.viewCount || 0), 0);
  const totalPosts = posts.length;
  const publishedPosts = posts.filter(p => p.isPublished).length;
  const avgViews = totalPosts > 0 ? Math.round(totalViews / totalPosts) : 0;

  // Posts mais populares
  const topPosts = [...posts]
    .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
    .slice(0, 5);

  // Criadores mais ativos
  const creatorStats: Record<string, { name: string; count: number; views: number }> = {};
  posts.forEach(post => {
    if (!creatorStats[post.author]) {
      creatorStats[post.author] = { name: post.author, count: 0, views: 0 };
    }
    creatorStats[post.author].count++;
    creatorStats[post.author].views += post.viewCount || 0;
  });

  const topCreators = Object.values(creatorStats)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard de Estatísticas</h1>
          <p className="text-gray-600 mt-2">Visão geral do desempenho do blog</p>
        </div>

        {/* Estatísticas Principais */}
        <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total de Posts</p>
                <p className="text-3xl font-bold">{totalPosts}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Posts Publicados</p>
                <p className="text-3xl font-bold">{publishedPosts}</p>
              </div>
              <Eye className="h-8 w-8 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total de Visualizações</p>
                <p className="text-3xl font-bold">{totalViews.toLocaleString()}</p>
              </div>
              <Eye className="h-8 w-8 text-purple-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Média de Visualizações</p>
                <p className="text-3xl font-bold">{avgViews}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Posts Mais Populares */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Posts Mais Populares
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topPosts.length === 0 ? (
              <p className="text-gray-600 text-center py-8">Nenhum post ainda</p>
            ) : (
              topPosts.map((post, index) => (
                <div key={post.id} className="flex items-start gap-3 pb-3 border-b last:border-b-0">
                  <span className="text-lg font-bold text-gray-400 w-6">#{index + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{post.title}</p>
                    <p className="text-xs text-gray-600">{post.author}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{post.viewCount}</p>
                    <p className="text-xs text-gray-600">visualizações</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Criadores Mais Ativos */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Criadores Mais Ativos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topCreators.length === 0 ? (
              <p className="text-gray-600 text-center py-8">Nenhum criador ainda</p>
            ) : (
              topCreators.map((creator, index) => (
                <div key={creator.name} className="flex items-start gap-3 pb-3 border-b last:border-b-0">
                  <span className="text-lg font-bold text-gray-400 w-6">#{index + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{creator.name}</p>
                    <p className="text-xs text-gray-600">{creator.count} post{creator.count !== 1 ? 's' : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{creator.views}</p>
                    <p className="text-xs text-gray-600">visualizações</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
      </div>
    </AdminLayout>
  );
}
