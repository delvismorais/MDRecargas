import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Search, Eye, Calendar } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function BlogSearch() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedAuthor, setSelectedAuthor] = useState<string>("");
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    setSEOTags({
      title: 'Buscar Posts | Blog Morásio Digital',
      description: 'Busque posts no blog da Morásio Digital. Encontre dicas, notícias e guias sobre seus jogos favoritos.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'busca', 'blog', 'posts'],
    });
  }, []);

  const { data: allPosts = [] } = trpc.blog.list.useQuery();
  
  // Usar a busca do tRPC
  const { data: searchResults = [], isLoading } = (trpc.blog.search as any).useQuery(
    {
      query: searchQuery,
      category: selectedCategory || undefined,
      author: selectedAuthor || undefined,
    },
    {
      enabled: hasSearched && searchQuery.length > 0,
    }
  );

  const categories = Array.from(
    new Set(allPosts?.filter(p => p.category).map(p => p.category) || [])
  );

  const authors = Array.from(
    new Set(allPosts?.map(p => p.author) || [])
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setHasSearched(true);
    }
  };

  const handleReset = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedAuthor("");
    setHasSearched(false);
  };

  return (
    <div className="min-h-screen flex flex-col md-legacy-page">
      <Header />
      <div className="md-page-hero">
        <div className="container py-12 md:py-16 text-center">
          <span className="inline-block bg-[#f5b721] text-black px-3 py-1 text-[9px] font-black uppercase tracking-[.14em] mb-4">
            Pesquisa editorial
          </span>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-[-.045em] text-white leading-[.88]">
            Procurar no Blog
          </h1>
          <p className="mt-3 text-sm text-white/70 max-w-lg mx-auto">
            Encontre artigos, guias e notícias por palavra-chave, categoria ou criador.
          </p>
        </div>
      </div>

      <main className="flex-1 py-12 md:py-16">
        <div className="container max-w-4xl">

          {/* Search Form */}
          <Card className="mb-8">
            <CardContent className="pt-6 space-y-4">
              <form onSubmit={handleSearch} className="space-y-4">
                <div>
                  <label htmlFor="search" className="text-sm font-medium">
                    Buscar
                  </label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="search"
                      placeholder="Digite uma palavra-chave..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Button type="submit" className="gap-2">
                      <Search className="h-4 w-4" />
                      Buscar
                    </Button>
                  </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="category" className="text-sm font-medium">
                      Categoria
                    </label>
                    <select
                      id="category"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full mt-2 px-3 py-2 border border-input rounded-md bg-background text-foreground"
                    >
                      <option value="">Todas as categorias</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat || ""}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="author" className="text-sm font-medium">
                      Autor
                    </label>
                    <select
                      id="author"
                      value={selectedAuthor}
                      onChange={(e) => setSelectedAuthor(e.target.value)}
                      className="w-full mt-2 px-3 py-2 border border-input rounded-md bg-background text-foreground"
                    >
                      <option value="">Todos os autores</option>
                      {authors.map((author) => (
                        <option key={author} value={author}>
                          {author}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {hasSearched && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="w-full"
                  >
                    Limpar Filtros
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          {/* Results */}
          {hasSearched && (
            <>
              {isLoading ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">Buscando posts...</p>
                  </CardContent>
                </Card>
              ) : searchResults.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-lg font-medium">Nenhum post encontrado</p>
                    <p className="text-muted-foreground">
                      Tente usar outras palavras-chave ou filtros
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {searchResults.length} resultado{searchResults.length !== 1 ? "s" : ""} encontrado{searchResults.length !== 1 ? "s" : ""}
                  </p>

                  {searchResults.map((post: any) => (
                    <Card
                      key={post.id}
                      className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => navigate(`/blog/post/${post.slug}`)}
                    >
                      <div className="flex flex-col md:flex-row">
                        {post.imageUrl && (
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            className="w-full md:w-48 h-48 object-cover"
                          />
                        )}
                        <CardContent className="flex-1 pt-6">
                          <div className="space-y-3">
                            <div>
                              <h3 className="text-xl font-bold hover:text-primary transition-colors">
                                {post.title}
                              </h3>
                              {post.category && (
                                <Badge variant="secondary" className="mt-2">
                                  {post.category}
                                </Badge>
                              )}
                            </div>

                            {post.excerpt && (
                              <p className="text-muted-foreground line-clamp-2">
                                {post.excerpt}
                              </p>
                            )}

                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground pt-2">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                              </div>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                {post.viewCount} visualizações
                              </div>
                              <div className="text-sm">
                                Por <button type="button" onClick={(event) => { event.stopPropagation(); navigate(`/blog/autor/${encodeURIComponent(post.author)}`); }} className="font-medium text-foreground underline-offset-2 hover:text-primary hover:underline">{post.author}</button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
