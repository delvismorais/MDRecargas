import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Loader2, Eye, Search, X, Filter } from "lucide-react";
import { Link } from "wouter";
import PostLikes from "@/components/PostLikes";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function Blog() {
  const postsQuery = trpc.blog.list.useQuery();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setSEOTags({
      title: 'Blog | Morásio Digital - Dicas e Notícias de Jogos',
      description: 'Leia dicas, notícias e guias sobre seus jogos favoritos. Blog da Morásio Digital com conteúdo exclusivo para gamers.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'blog', 'dicas', 'guias', 'notícias'],
    });
  }, []);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('pt-AO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Extrair categorias e autores únicos
  const categories = Array.from(
    new Set(postsQuery.data?.map((post: any) => post.category).filter(Boolean))
  ) as string[];

  const authors = Array.from(
    new Set(postsQuery.data?.map((post: any) => post.author).filter(Boolean))
  ) as string[];

  // Função para filtrar por data
  const isWithinDateRange = (postDate: Date, range: string | null) => {
    if (!range) return true;
    const date = new Date(postDate);
    const now = new Date();
    
    switch (range) {
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= weekAgo;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return date >= monthAgo;
      case 'year':
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return date >= yearAgo;
      default:
        return true;
    }
  };

  // Filtrar posts baseado em todos os critérios
  const filteredPosts = postsQuery.data?.filter((post: any) => {
    if (!post.isPublished) return false;
    
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      post.title.toLowerCase().includes(searchLower) ||
      post.content.toLowerCase().includes(searchLower) ||
      post.author.toLowerCase().includes(searchLower) ||
      (post.excerpt && post.excerpt.toLowerCase().includes(searchLower));

    const matchesCategory = !selectedCategory || post.category === selectedCategory;
    const matchesAuthor = !selectedAuthor || post.author === selectedAuthor;
    const matchesDate = isWithinDateRange(post.createdAt, selectedDateRange);

    return matchesSearch && matchesCategory && matchesAuthor && matchesDate;
  }) || [];

  const activeFilters = [selectedCategory, selectedAuthor, selectedDateRange].filter(Boolean).length;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container max-w-4xl">
          <div className="mb-12 flex justify-between items-start">
            <div>
              <h1 className="text-4xl font-bold mb-4">Blog Morásio</h1>
              <p className="text-lg text-muted-foreground">
                Dicas, notícias e guias sobre seus jogos favoritos
              </p>
            </div>
            <Link href="/blog/enviar">
              <Button>Enviar Post</Button>
            </Link>
          </div>

          {/* Campo de Busca */}
          <div className="mb-8 relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Buscar posts por título, autor ou conteúdo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-2">
                {filteredPosts.length} resultado{filteredPosts.length !== 1 ? "s" : ""} encontrado{filteredPosts.length !== 1 ? "s" : ""}
              </p>
            )}
          </div>

          {/* Botão de Filtros */}
          <div className="mb-6 flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              Filtros {activeFilters > 0 && `(${activeFilters})`}
            </Button>
            {activeFilters > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedAuthor(null);
                  setSelectedDateRange(null);
                }}
              >
                Limpar filtros
              </Button>
            )}
          </div>

          {/* Painel de Filtros */}
          {showFilters && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Filtro por Categoria */}
                  <div>
                    <h3 className="font-semibold mb-3">Categoria</h3>
                    <div className="space-y-2">
                      {categories.map((category) => (
                        <label key={category} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedCategory === category}
                            onChange={() =>
                              setSelectedCategory(
                                selectedCategory === category ? null : category
                              )
                            }
                            className="rounded"
                          />
                          <span className="text-sm">{category}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Filtro por Autor */}
                  <div>
                    <h3 className="font-semibold mb-3">Autor</h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {authors.map((author) => (
                        <label key={author} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedAuthor === author}
                            onChange={() =>
                              setSelectedAuthor(
                                selectedAuthor === author ? null : author
                              )
                            }
                            className="rounded"
                          />
                          <span className="text-sm truncate">{author}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Filtro por Data */}
                  <div>
                    <h3 className="font-semibold mb-3">Data</h3>
                    <div className="space-y-2">
                      {[
                        { value: 'week', label: 'Última semana' },
                        { value: 'month', label: 'Último mês' },
                        { value: 'year', label: 'Último ano' },
                      ].map(({ value, label }) => (
                        <label key={value} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedDateRange === value}
                            onChange={() =>
                              setSelectedDateRange(
                                selectedDateRange === value ? null : value
                              )
                            }
                            className="rounded"
                          />
                          <span className="text-sm">{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {postsQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredPosts.length > 0 ? (
            <div className="grid gap-6">
              {filteredPosts.map((post: any) => (
                <Card key={post.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="pt-6">
                    <div className="grid md:grid-cols-3 gap-6">
                      {post.imageUrl && (
                        <div className="md:col-span-1">
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            className="w-full h-48 object-cover rounded-md"
                          />
                        </div>
                      )}
                      <div className={post.imageUrl ? "md:col-span-2" : "md:col-span-3"}>
                        <h2 className="text-2xl font-bold mb-2">{post.title}</h2>
                        <div className="flex items-center gap-3 mb-4">
                          {/* Avatar do Criador */}
                          {post.authorAvatarUrl ? (
                            <img
                              src={post.authorAvatarUrl}
                              alt={post.author}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center text-white text-xs font-bold">
                              {post.author.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-muted-foreground">
                                {formatDate(post.createdAt)}
                              </span>
                              <span className="text-sm text-muted-foreground">•</span>
                              <Link href={`/creator/${encodeURIComponent(post.author.split('(')[0].trim())}`}>
                                <span className="text-sm font-medium text-purple-600 hover:underline cursor-pointer">
                                  {post.author}
                                </span>
                              </Link>
                              {post.author && post.author.includes('(') && (
                                <span className="inline-block bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                                  ⭐ Criador Destaque
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {post.category && (
                          <div className="mb-3">
                            <span className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                              {post.category}
                            </span>
                          </div>
                        )}
                        <p className="text-muted-foreground mb-4 line-clamp-3">
                          {post.excerpt || post.content.substring(0, 200)}...
                        </p>
                        <div className="flex items-center justify-between">
                          <Link href={`/blog/${post.slug}`}>
                            <Button className="gap-2">Ver Mais <span>→</span></Button>
                          </Link>
                          <div className="flex items-center gap-2">
                            <PostLikes postId={post.id} initialLikes={post.likeCount} />
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Eye className="h-4 w-4" />
                              <span>{post.viewCount}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-lg text-muted-foreground">
                Nenhum post encontrado com os filtros selecionados.
              </p>
              {(searchQuery || selectedCategory || selectedAuthor || selectedDateRange) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory(null);
                    setSelectedAuthor(null);
                    setSelectedDateRange(null);
                  }}
                  className="mt-4"
                >
                  Limpar filtros
                </Button>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
