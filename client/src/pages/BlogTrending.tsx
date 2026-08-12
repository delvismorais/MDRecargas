import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Loader2, TrendingUp, Eye, Heart, MessageCircle } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function BlogTrending() {
  const [, setLocation] = useLocation();
  const [period, setPeriod] = useState<"week" | "month" | "all">("month");

  useEffect(() => {
    setSEOTags({
      title: 'Posts em Alta | Blog Morásio Digital',
      description: 'Veja os posts mais populares e engajados do blog da Morásio Digital. Descubra o que a comunidade está amando.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'trending', 'popular', 'engajamento'],
    });
  }, []);

  const trendingQuery = trpc.blog.trending.useQuery({ period });

  const getTrendingScore = (post: any) => {
    return post.viewCount + (post.likeCount * 2);
  };

  const sortedPosts = trendingQuery.data
    ? [...trendingQuery.data].sort((a, b) => getTrendingScore(b) - getTrendingScore(a))
    : [];

  const topPosts = sortedPosts.slice(0, 5);
  const topAuthors = sortedPosts
    .reduce((acc: any[], post) => {
      const existing = acc.find(a => a.author === post.author);
      if (existing) {
        existing.count += 1;
        existing.views += post.viewCount;
      } else {
        acc.push({ author: post.author, count: 1, views: post.viewCount });
      }
      return acc;
    }, [])
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const periodLabel = {
    week: "Última Semana",
    month: "Último Mês",
    all: "Todos os Tempos",
  };

  return (
    <div className="min-h-screen flex flex-col md-legacy-page">
      <Header />
      <div className="md-page-hero">
        <div className="container py-12 md:py-16">
          <span className="inline-block bg-[#ee3c2d] text-white px-3 py-1 text-[9px] font-black uppercase tracking-[.14em] mb-4">
            Em alta
          </span>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-[-.045em] text-white leading-[.88]">
            Posts em Tendência
          </h1>
          <p className="mt-3 text-sm text-white/70 max-w-xl">
            Descubra os artigos mais populares, criadores em destaque e estatísticas de engajamento da comunidade.
          </p>
        </div>
      </div>

      <main className="flex-1 container py-10 md:py-16">
        <div className="max-w-6xl mx-auto">

          {/* Period Selector */}
          <div className="mb-8 flex gap-2">
            <Select value={period} onValueChange={(value: any) => setPeriod(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Última Semana</SelectItem>
                <SelectItem value="month">Último Mês</SelectItem>
                <SelectItem value="all">Todos os Tempos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {trendingQuery.isLoading && (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {!trendingQuery.isLoading && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Content - Top Posts */}
              <div className="lg:col-span-2 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-4">Posts Mais Populares</h2>
                  
                  {sortedPosts.length === 0 ? (
                    <Card>
                      <CardContent className="py-12 text-center">
                        <p className="text-muted-foreground">Nenhum post encontrado para este período.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {sortedPosts.map((post, index) => (
                        <Card
                          key={post.id}
                          className="cursor-pointer hover:shadow-lg transition-shadow"
                          onClick={() => setLocation(`/blog/${post.slug}`)}
                        >
                          <CardContent className="p-6">
                            <div className="flex gap-4">
                              <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                <span className="text-lg font-bold text-primary">#{index + 1}</span>
                              </div>
                              
                              {post.imageUrl && (
                                <img
                                  src={post.imageUrl}
                                  alt={post.title}
                                  className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
                                />
                              )}
                              
                              <div className="flex-1">
                                <h3 className="text-lg font-bold mb-2">{post.title}</h3>
                                <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                                  {post.excerpt || post.content.substring(0, 100)}...
                                </p>
                                
                                <div className="flex flex-wrap gap-4 text-sm">
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Eye className="w-4 h-4" />
                                    {post.viewCount} visualizações
                                  </div>
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Heart className="w-4 h-4" />
                                    {post.likeCount} curtidas
                                  </div>
                                  <div className="text-muted-foreground">
                                    Por {post.author}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Sidebar - Top Authors */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Criadores em Destaque
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {topAuthors.length === 0 ? (
                      <p className="text-muted-foreground text-sm">Nenhum criador encontrado.</p>
                    ) : (
                      topAuthors.map((author, index) => (
                        <div key={author.author} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div>
                            <p className="font-medium">{author.author}</p>
                            <p className="text-xs text-muted-foreground">
                              {author.count} post{author.count !== 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-primary">#{index + 1}</p>
                            <p className="text-xs text-muted-foreground">{author.views} views</p>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Statistics */}
                <Card>
                  <CardHeader>
                    <CardTitle>Estatísticas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Total de Posts</p>
                      <p className="text-2xl font-bold">{sortedPosts.length}</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Total de Visualizações</p>
                      <p className="text-2xl font-bold">
                        {sortedPosts.reduce((sum, p) => sum + p.viewCount, 0)}
                      </p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Total de Curtidas</p>
                      <p className="text-2xl font-bold">
                        {sortedPosts.reduce((sum, p) => sum + p.likeCount, 0)}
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
