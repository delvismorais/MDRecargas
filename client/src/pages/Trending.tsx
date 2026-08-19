import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Eye, TrendingUp, Calendar } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function Trending() {
  const [, navigate] = useLocation();
  const [period, setPeriod] = useState<"week" | "month" | "all">("month");

  useEffect(() => {
    setSEOTags({
      title: 'Em Alta | Blog MD Recargas',
      description: 'Confira os posts mais populares do blog da Morásio Digital. Descubra o que está em alta entre os gamers.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'trending', 'popular', 'em alta'],
    });
  }, []);

  // Usar trending do tRPC
  const { data: trendingPosts = [], isLoading } = (trpc.blog.trending as any).useQuery({
    period,
  });

  const topPosts = trendingPosts.slice(0, 5);
  const topCreators = Array.from(
    new Map(
      trendingPosts.map((post: any) => [
        post.author,
        {
          author: post.author,
          count: (trendingPosts.filter((p: any) => p.author === post.author) || []).length,
          totalViews: trendingPosts
            .filter((p: any) => p.author === post.author)
            .reduce((sum: number, p: any) => sum + p.viewCount, 0),
        }
      ])
    ).values()
  ).sort((a: any, b: any) => b.totalViews - a.totalViews).slice(0, 5);

  const getPeriodLabel = () => {
    switch (period) {
      case "week":
        return "Últimos 7 dias";
      case "month":
        return "Últimos 30 dias";
      case "all":
        return "Todos os tempos";
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container max-w-6xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-primary" />
              Posts em Tendência
            </h1>
            <p className="text-muted-foreground">
              Descubra os posts mais populares e criadores destaque
            </p>
          </div>

          {/* Period Filter */}
          <div className="flex gap-2 mb-8">
            {(["week", "month", "all"] as const).map((p) => (
              <Button
                key={p}
                variant={period === p ? "default" : "outline"}
                onClick={() => setPeriod(p)}
              >
                {p === "week" ? "Esta Semana" : p === "month" ? "Este Mês" : "Todos os Tempos"}
              </Button>
            ))}
          </div>

          {isLoading ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">Carregando posts em tendência...</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Trending Posts */}
              <div className="lg:col-span-2 space-y-4">
                <h2 className="text-2xl font-bold mb-4">Posts Mais Populares</h2>

                {trendingPosts.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <p className="text-muted-foreground">Nenhum post encontrado para este período</p>
                    </CardContent>
                  </Card>
                ) : (
                  trendingPosts.map((post: any, index: number) => (
                    <Card
                      key={post.id}
                      className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => navigate(`/blog/post/${post.slug}`)}
                    >
                      <div className="flex gap-4 p-6">
                        <div className="flex-shrink-0">
                          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold text-lg">
                            #{index + 1}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold hover:text-primary transition-colors line-clamp-2">
                            {post.title}
                          </h3>

                          {post.category && (
                            <Badge variant="secondary" className="mt-2">
                              {post.category}
                            </Badge>
                          )}

                          {post.excerpt && (
                            <p className="text-muted-foreground text-sm mt-2 line-clamp-2">
                              {post.excerpt}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-3">
                            <div className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              {post.viewCount} visualizações
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                            </div>
                            <div className="text-sm">
                              Por <button type="button" onClick={(event) => { event.stopPropagation(); navigate(`/blog/autor/${encodeURIComponent(post.author)}`); }} className="font-medium text-foreground underline-offset-2 hover:text-primary hover:underline">{post.author}</button>
                            </div>
                          </div>
                        </div>

                        {post.imageUrl && (
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            className="w-24 h-24 object-cover rounded flex-shrink-0"
                          />
                        )}
                      </div>
                    </Card>
                  ))
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Top Creators */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Criadores Destaque</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {topCreators.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Nenhum criador encontrado</p>
                    ) : (
                      topCreators.map((creator: any, index: number) => (
                        <div
                          key={creator.author}
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                          onClick={() => navigate(`/blog/autor/${encodeURIComponent(creator.author)}`)}
                        >
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{creator.author}</p>
                            <p className="text-xs text-muted-foreground">
                              {creator.totalViews} visualizações
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Stats */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Estatísticas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Período</p>
                      <p className="font-medium">{getPeriodLabel()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Posts Totais</p>
                      <p className="font-medium text-2xl">{trendingPosts.length}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Visualizações Totais</p>
                      <p className="font-medium text-2xl">
                        {trendingPosts.reduce((sum: number, p: any) => sum + p.viewCount, 0)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
