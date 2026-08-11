import { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Link, useLocation, useSearch } from "wouter";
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

  // Fetch all products (no categoryId filter — we handle filtering client-side
  // so that products from other categories appear as suggestions below)
  const { data: products, isLoading } = trpc.products.list.useQuery({});
  const { data: categories } = trpc.categories.list.useQuery();

  // useSearch() reacts to URL changes in SPA navigation (wouter 3.x)
  const searchString = useSearch();

  // Read ?categoria= URL param and auto-select the matching category
  useEffect(() => {
    if (!categories) return;
    const params = new URLSearchParams(searchString || window.location.search);
    const slug = params.get("categoria");
    if (slug) {
      const cat = categories.find((c: any) => c.slug === slug);
      if (cat) {
        setSelectedCategory(cat.id);
      } else {
        // Slug not found — clear selection
        setSelectedCategory(undefined);
      }
    } else {
      // No categoria param — clear selection (e.g. user navigated back)
      setSelectedCategory(undefined);
    }
  }, [categories, searchString]);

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
    if (!products) return { primary: [] as any[], suggestions: [] as any[], total: 0 };
    
    // 1. Filtrar por subcategoria se selecionada
    const filtered = selectedSubCategory 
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
      const sorted = [...prods];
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

    const primary = sortProducts(categoryMatched);
    const suggestions = sortProducts(others);

    return { primary, suggestions, total: primary.length + suggestions.length };
  }, [products, selectedCategory, selectedSubCategory, sortBy]);

  const handleClearFilters = () => {
    setSelectedCategory(undefined);
    setSelectedSubCategory(undefined);
    setSortBy("featured");
  };

  const hasActiveFilters = selectedCategory !== undefined || selectedSubCategory !== undefined || sortBy !== "featured";

  // Helper to render a product card
  const renderProductCard = (product: any, index: number) => {
    const category = categories?.find((c: any) => c.id === product.categoryId);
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
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 bg-slate-950">
        {/* Page Header with Search */}
        <section className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 py-8 sm:py-12 border-b border-slate-800">
          <div className="container">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black mb-2 sm:mb-4 text-white uppercase tracking-wider">Todos os Produtos</h1>
            <p className="text-sm sm:text-base md:text-lg text-slate-300 mb-4 sm:mb-6">
              Escolha entre centenas de opções de recarga para seus jogos favoritos
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl">
              <ProductSearch placeholder="Busque por Free Fire, Delta Force, Black Clover..." />
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="py-4 sm:py-6 border-b border-slate-800 bg-slate-900/50">
          <div className="container">
            <div className="flex flex-col gap-4">
              {/* First Row: Category, SubCategory, Sort */}
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-bold text-white uppercase tracking-wide">Filtros</span>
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
                  <span className="text-xs text-slate-300">Filtros ativos:</span>
                  {selectedCategory && (
                    <Badge className="flex items-center gap-1 bg-slate-700 text-white border border-slate-600">
                      {categories?.find(c => c.id === selectedCategory)?.name}
                      <button onClick={() => setSelectedCategory(undefined)} className="ml-1">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {selectedSubCategory && (
                    <Badge className="flex items-center gap-1 bg-slate-700 text-white border border-slate-600">
                      {selectedSubCategory}
                      <button onClick={() => setSelectedSubCategory(undefined)} className="ml-1">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {sortBy !== "featured" && (
                    <Badge className="flex items-center gap-1 bg-slate-700 text-white border border-slate-600">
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
                    className="text-xs h-7 text-white hover:text-white hover:bg-slate-800"
                  >
                    Limpar Tudo
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-6 sm:py-10 bg-slate-950">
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
            ) : processedProducts && processedProducts.total > 0 ? (
              <>
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <p className="text-xs sm:text-sm text-slate-300">
                    {processedProducts.total} produto{processedProducts.total !== 1 ? "s" : ""} encontrado{processedProducts.total !== 1 ? "s" : ""}
                    {selectedCategory && processedProducts.primary.length > 0 && (
                      <span className="ml-2 text-red-500 font-medium">
                        ({processedProducts.primary.length} nesta categoria)
                      </span>
                    )}
                  </p>
                </div>

                {/* Primary products — from selected category */}
                {processedProducts.primary.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                    {processedProducts.primary.map((product, index) => renderProductCard(product, index))}
                  </div>
                )}

                {/* Separator + suggestions from other categories */}
                {selectedCategory && processedProducts.suggestions.length > 0 && (
                  <>
                    <div className="my-8 sm:my-12">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent to-red-600" />
                        <span className="text-xs sm:text-sm text-red-500 font-bold px-3 py-1 bg-slate-900 rounded-full uppercase tracking-widest">
                          Outros Produtos
                        </span>
                        <div className="flex-1 h-px bg-gradient-to-l from-transparent to-red-600" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 opacity-90">
                      {processedProducts.suggestions.map((product, index) => renderProductCard(product, processedProducts.primary.length + index))}
                    </div>
                  </>
                )}

                {/* No category selected — show all products */}
                {!selectedCategory && processedProducts.primary.length === 0 && processedProducts.suggestions.length === 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                    {(products || []).map((product: any, index: number) => renderProductCard(product, index))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-300 mb-4">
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
