import { useState, useMemo, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Link, useLocation } from "wouter";
import { Star, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import ProductSearch from "@/components/ProductSearch";

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [sortBy, setSortBy] = useState<string>("featured");

  const { data: products, isLoading } = trpc.products.list.useQuery({
    categoryId: selectedCategory,
  });
  const { data: categories } = trpc.categories.list.useQuery();

  useEffect(() => {
    const categoryName = selectedCategory && categories 
      ? categories.find(c => c.id === selectedCategory)?.name 
      : null;
    
    setSEOTags({
      title: categoryName 
        ? `${categoryName} | ${APP_TITLE}` 
        : `Produtos | ${APP_TITLE}`,
      description: categoryName
        ? `Confira nossos produtos da categoria ${categoryName}. Recarga rápida, segura e com melhor preço.`
        : 'Explore todos os nossos produtos de recarga para seus jogos favoritos. Entrega instantânea e segura.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), categoryName || 'produtos'].filter(Boolean),
    });
  }, [selectedCategory, categories]);

  const sortedProducts = useMemo(() => {
    if (!products) return [];
    
    let sorted = [...products];
    switch (sortBy) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "popular":
        sorted.sort((a, b) => b.salesCount - a.salesCount);
        break;
      case "featured":
      default:
        sorted.sort((a, b) => b.isFeatured - a.isFeatured);
        break;
    }
    return sorted;
  }, [products, sortBy]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Page Header with Search */}
        <section className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent py-8 sm:py-12 border-b">
          <div className="container">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-4">Nossos Produtos</h1>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-4 sm:mb-6">
              Escolha entre centenas de opções de recarga para seus jogos favoritos
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl">
              <ProductSearch placeholder="Busque por Free Fire, Delta Force, Black Clover..." />
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="py-4 sm:py-6 border-b bg-muted/20">
          <div className="container">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Filtros</span>
              </div>
              
              <div className="flex flex-row gap-2 w-full sm:w-auto">
                <Select
                  value={selectedCategory?.toString() || "all"}
                  onValueChange={(value) => setSelectedCategory(value === "all" ? undefined : Number(value))}
                >
                  <SelectTrigger className="flex-1 sm:w-[180px] h-9 text-sm">
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Categorias</SelectItem>
                    {categories?.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="flex-1 sm:w-[160px] h-9 text-sm">
                    <SelectValue placeholder="Ordenar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="featured">Em Destaque</SelectItem>
                    <SelectItem value="popular">Mais Populares</SelectItem>
                    <SelectItem value="price-asc">Menor Preço</SelectItem>
                    <SelectItem value="price-desc">Maior Preço</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-6 sm:py-10">
          <div className="container">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-[4/3] rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : sortedProducts && sortedProducts.length > 0 ? (
              <>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">
                  {sortedProducts.length} produto{sortedProducts.length !== 1 ? "s" : ""} encontrado{sortedProducts.length !== 1 ? "s" : ""}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                  {sortedProducts.map((product) => {
                    const category = categories?.find(c => c.id === product.categoryId);
                    return (
                      <ProductCard
                        key={product.id}
                        id={product.id}
                        name={product.name}
                        slug={product.slug}
                        price={product.price}
                        originalPrice={product.originalPrice}
                        imageUrl={product.imageUrl}
                        bonus={product.bonus}
                        shortDescription={product.shortDescription}
                        categoryName={category?.name}
                        isFeatured={product.isFeatured}
                      />
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  Nenhum produto encontrado com os filtros selecionados.
                </p>
                <Button onClick={() => {
                  setSelectedCategory(undefined);
                  setSortBy("featured");
                }}>
                  Limpar Filtros
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
