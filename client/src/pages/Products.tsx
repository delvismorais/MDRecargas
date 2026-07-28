import { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Link, useLocation } from "wouter";
import { Star, Filter, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import ProductSearch from "@/components/ProductSearch";
import { motion } from "framer-motion";

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | undefined>();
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

  // Obter subcategorias únicas dos produtos
  const subCategories = useMemo(() => {
    if (!products) return [];
    const subs = new Set<string>();
    products.forEach((p: any) => {
      if (p.subCategory) subs.add(p.subCategory);
    });
    return Array.from(subs).sort();
  }, [products]);

  // Filtrar e ordenar produtos com lógica inteligente
  const processedProducts = useMemo(() => {
    if (!products) return [];
    
    // 1. Filtrar por subcategoria se selecionada
    let filtered = selectedSubCategory 
      ? products.filter((p: any) => p.subCategory === selectedSubCategory)
      : products;

    // 2. Separar em dois grupos: da categoria selecionada e outros
    let categoryMatched: any[] = [];
    let others: any[] = [];

    if (selectedCategory) {
      filtered.forEach((p: any) => {
        if (p.categoryId === selectedCategory) {
          categoryMatched.push(p);
        } else {
          others.push(p);
        }
      });
    } else {
      categoryMatched = filtered;
    }

    // 3. Ordenar cada grupo
    const sortProducts = (prods: any[]) => {
      let sorted = [...prods];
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
    };

    const sortedMatched = sortProducts(categoryMatched);
    const sortedOthers = sortProducts(others);

    // 4. Combinar: categoria selecionada primeiro, depois outros
    return [...sortedMatched, ...sortedOthers];
  }, [products, selectedCategory, selectedSubCategory, sortBy]);

  const handleClearFilters = () => {
    setSelectedCategory(undefined);
    setSelectedSubCategory(undefined);
    setSortBy("featured");
  };

  const hasActiveFilters = selectedCategory !== undefined || selectedSubCategory !== undefined || sortBy !== "featured";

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
            <div className="flex flex-col gap-4">
              {/* First Row: Category, SubCategory, Sort */}
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-semibold">Filtros</span>
                </div>
                
                <div className="flex flex-row gap-2 w-full sm:w-auto flex-wrap">
                  {/* Categoria */}
                  <Select
                    value={selectedCategory?.toString() || "all"}
                    onValueChange={(value) => {
                      setSelectedCategory(value === "all" ? undefined : Number(value));
                      setSelectedSubCategory(undefined); // Reset subcategory when changing category
                    }}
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

                  {/* Subcategoria */}
                  {subCategories.length > 0 && (
                    <Select
                      value={selectedSubCategory || "all"}
                      onValueChange={(value) => setSelectedSubCategory(value === "all" ? undefined : value)}
                    >
                      <SelectTrigger className="flex-1 sm:w-[180px] h-9 text-sm">
                        <SelectValue placeholder="Subcategoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Subcategorias</SelectItem>
                        {subCategories.map((sub) => (
                          <SelectItem key={sub} value={sub}>
                            {sub}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {/* Ordenação */}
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

              {/* Active Filters Display */}
              {hasActiveFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap gap-2 items-center"
                >
                  <span className="text-xs text-muted-foreground">Filtros ativos:</span>
                  {selectedCategory && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      {categories?.find(c => c.id === selectedCategory)?.name}
                      <button onClick={() => setSelectedCategory(undefined)} className="ml-1">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {selectedSubCategory && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      {selectedSubCategory}
                      <button onClick={() => setSelectedSubCategory(undefined)} className="ml-1">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {sortBy !== "featured" && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Ordenação: {sortBy === "price-asc" ? "Menor Preço" : sortBy === "price-desc" ? "Maior Preço" : "Mais Populares"}
                      <button onClick={() => setSortBy("featured")} className="ml-1">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFilters}
                    className="text-xs h-6"
                  >
                    Limpar Tudo
                  </Button>
                </motion.div>
              )}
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
            ) : processedProducts && processedProducts.length > 0 ? (
              <>
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {processedProducts.length} produto{processedProducts.length !== 1 ? "s" : ""} encontrado{processedProducts.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                  {processedProducts.map((product, index) => {
                    const category = categories?.find(c => c.id === product.categoryId);
                    const isFromSelectedCategory = selectedCategory && product.categoryId === selectedCategory;
                    
                    return (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index * 0.05, 0.3) }}
                      >
                        <ProductCard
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
                      </motion.div>
                    );
                  })}
                </div>

                {/* Separator for suggestions if there are products from other categories */}
                {selectedCategory && processedProducts.some((p: any) => p.categoryId !== selectedCategory) && (
                  <div className="my-8 sm:my-12">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs sm:text-sm text-muted-foreground font-medium">Sugestões de Outros Produtos</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  Nenhum produto encontrado com os filtros selecionados.
                </p>
                <Button onClick={handleClearFilters}>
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
