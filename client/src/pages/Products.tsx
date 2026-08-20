import { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { APP_TITLE } from "@/const";
import { useLocation, useSearch } from "wouter";
import { Filter, X, SlidersHorizontal, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import ProductSearch from "@/components/ProductSearch";
import { motion } from "framer-motion";
import { RECARGUINHA_POSES } from "@/lib/mascot";

export default function Products() {
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | undefined>();
  const [sortBy, setSortBy] = useState<string>("featured");
  const { data: products, isLoading } = trpc.products.list.useQuery({});
  const { data: categories } = trpc.categories.list.useQuery();
  const searchString = useSearch();
  const [, setLocation] = useLocation();
  const searchQuery = useMemo(() => {
    const params = new URLSearchParams(searchString || window.location.search);
    return params.get("busca")?.trim() || "";
  }, [searchString]);

  useEffect(() => {
    if (!categories) return;
    const params = new URLSearchParams(searchString || window.location.search);
    const slug = params.get("categoria");
    const category = slug ? categories.find((item: any) => item.slug === slug) : undefined;
    setSelectedCategory(category?.id);
  }, [categories, searchString]);

  useEffect(() => {
    const categoryName = selectedCategory && categories ? categories.find((category) => category.id === selectedCategory)?.name : null;
    setSEOTags({
      title: categoryName ? `${categoryName} | ${APP_TITLE}` : `Produtos | ${APP_TITLE}`,
      description: categoryName
        ? `Confira os produtos de ${categoryName}. Recarga rápida, segura e com bom preço.`
        : "Explore todas as recargas para os seus jogos favoritos. Compra simples, segura e rápida.",
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: "website",
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), categoryName || "produtos"].filter(Boolean),
    });
  }, [selectedCategory, categories]);

  const subCategories = useMemo(() => {
    if (!products) return [];
    return Array.from(new Set(products.map((product: any) => product.subCategory).filter(Boolean))).sort() as string[];
  }, [products]);

  const processedProducts = useMemo(() => {
    if (!products) return { primary: [] as any[], suggestions: [] as any[], total: 0 };
    const normalizedSearch = searchQuery.toLocaleLowerCase("pt-AO");
    const filtered = products.filter((product: any) => {
      const categoryName = categories?.find((category: any) => category.id === product.categoryId)?.name || "";
      const searchableText = [product.name, product.shortDescription, product.description, product.subCategory, categoryName]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("pt-AO");
      const matchesSearch = !normalizedSearch || searchableText.includes(normalizedSearch);
      const matchesSubCategory = !selectedSubCategory || product.subCategory === selectedSubCategory;
      return matchesSearch && matchesSubCategory;
    });
    const categoryMatched: any[] = [];
    const others: any[] = [];

    filtered.forEach((product: any) => {
      if (!selectedCategory || product.categoryId === selectedCategory) categoryMatched.push(product);
      else others.push(product);
    });

    const sortProducts = (items: any[]) => [...items].sort((left, right) => {
      if (sortBy === "price-asc") return left.price - right.price;
      if (sortBy === "price-desc") return right.price - left.price;
      if (sortBy === "popular") return (right.salesCount || 0) - (left.salesCount || 0);
      return (right.isFeatured || 0) - (left.isFeatured || 0);
    });

    const primary = sortProducts(categoryMatched);
    const suggestions = sortProducts(others);
    return { primary, suggestions, total: primary.length + suggestions.length };
  }, [products, categories, searchQuery, selectedCategory, selectedSubCategory, sortBy]);

  const clearFilters = () => {
    setSelectedCategory(undefined);
    setSelectedSubCategory(undefined);
    setSortBy("featured");
    setLocation("/produtos");
  };
  const hasActiveFilters = Boolean(searchQuery) || selectedCategory !== undefined || selectedSubCategory !== undefined || sortBy !== "featured";
  const categoryName = selectedCategory ? categories?.find((category) => category.id === selectedCategory)?.name : undefined;

  const renderProductCard = (product: any, index: number) => {
    const category = categories?.find((item: any) => item.id === product.categoryId);
    return (
      <motion.div key={product.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.045, 0.3) }}>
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
          salesCount={product.salesCount}
        />
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main>
        <section className="relative overflow-hidden bg-[#171717] py-14 text-white md:py-20">
          <div className="pointer-events-none absolute -right-10 top-[-50px] select-none font-display text-[15rem] font-black leading-none text-white/[.035] md:text-[22rem]">LOJA</div>
          <div className="container relative z-10 grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#f5b721]">Catálogo de jogos e recargas</p>
              <h1 className="font-display mt-3 text-6xl font-black uppercase leading-[.78] tracking-[-.055em] text-white md:text-8xl">Encontre a<br /><span className="text-[#f5b721]">recarga certa.</span></h1>
              <p className="mt-6 max-w-xl text-sm leading-7 text-white/65">Mantenha a partida viva. Filtre por jogo, plataforma e opção para comprar com rapidez.</p>
            </div>
            <div className="relative flex min-h-[370px] w-full items-end justify-end pb-8 lg:min-h-[320px] lg:pb-0"><div className="absolute inset-x-0 top-0 z-0 flex justify-end"><div className="md-float"><img src={RECARGUINHA_POSES.productsCta} alt="Recarguinha a apresentar os produtos" className="md-mascot-interactive h-[270px] w-[190px] object-contain object-right opacity-95 drop-shadow-[0_18px_20px_rgba(0,0,0,.3)] lg:h-[360px] lg:w-[280px]" loading="eager" /></div></div><div className="relative z-10 w-full border border-white/20 bg-[#171717]/70 p-1 backdrop-blur-sm"><ProductSearch placeholder="Procure Free Fire, Delta Force, PlayStation..." /></div></div>
          </div>
        </section>

        <section className="border-b border-black/10 bg-[#f0ede4] py-5">
          <div className="container space-y-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#171717]"><SlidersHorizontal className="h-4 w-4 text-[#ee3c2d]" /> Filtros do catálogo</div>
              <div className="grid w-full gap-2 sm:grid-cols-2 xl:flex xl:w-auto">
                <Select value={selectedCategory?.toString() || "all"} onValueChange={(value) => { setSelectedCategory(value === "all" ? undefined : Number(value)); setSelectedSubCategory(undefined); }}>
                  <SelectTrigger className="h-10 rounded-none border-black/15 bg-[#fbfaf6] text-xs font-semibold text-[#171717] xl:w-[210px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
                  <SelectContent className="rounded-none border-black/15 bg-[#fbfaf6]">
                    <SelectItem value="all">Todas as categorias</SelectItem>
                    {categories?.map((category: any) => <SelectItem key={category.id} value={category.id.toString()}>{category.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {subCategories.length > 0 && (
                  <Select value={selectedSubCategory || "all"} onValueChange={(value) => setSelectedSubCategory(value === "all" ? undefined : value)}>
                    <SelectTrigger className="h-10 rounded-none border-black/15 bg-[#fbfaf6] text-xs font-semibold text-[#171717] xl:w-[190px]"><SelectValue placeholder="Subcategoria" /></SelectTrigger>
                    <SelectContent className="rounded-none border-black/15 bg-[#fbfaf6]">
                      <SelectItem value="all">Todas as opções</SelectItem>
                      {subCategories.map((subcategory) => <SelectItem key={subcategory} value={subcategory}>{subcategory}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="h-10 rounded-none border-black/15 bg-[#fbfaf6] text-xs font-semibold text-[#171717] xl:w-[175px]"><SelectValue placeholder="Ordenar" /></SelectTrigger>
                  <SelectContent className="rounded-none border-black/15 bg-[#fbfaf6]">
                    <SelectItem value="featured">Em destaque</SelectItem>
                    <SelectItem value="popular">Mais populares</SelectItem>
                    <SelectItem value="price-asc">Menor preço</SelectItem>
                    <SelectItem value="price-desc">Maior preço</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[.12em] text-black/45">Ativos:</span>
                {searchQuery && <Badge className="rounded-none bg-[#f5b721] px-2 py-1 text-[10px] text-black hover:bg-[#f5b721]">Busca: {searchQuery}<button onClick={clearFilters} className="ml-2"><X className="h-3 w-3" /></button></Badge>}
                {selectedCategory && <Badge className="rounded-none bg-[#171717] px-2 py-1 text-[10px] text-white hover:bg-[#171717]">{categoryName}<button onClick={() => setSelectedCategory(undefined)} className="ml-2"><X className="h-3 w-3" /></button></Badge>}
                {selectedSubCategory && <Badge className="rounded-none bg-[#171717] px-2 py-1 text-[10px] text-white hover:bg-[#171717]">{selectedSubCategory}<button onClick={() => setSelectedSubCategory(undefined)} className="ml-2"><X className="h-3 w-3" /></button></Badge>}
                {sortBy !== "featured" && <Badge className="rounded-none bg-[#f5b721] px-2 py-1 text-[10px] text-black hover:bg-[#f5b721]">Ordenação aplicada<button onClick={() => setSortBy("featured")} className="ml-2"><X className="h-3 w-3" /></button></Badge>}
                <button onClick={clearFilters} className="ml-1 text-[10px] font-black uppercase tracking-[.1em] text-[#ee3c2d] hover:underline">Limpar filtros</button>
              </div>
            )}
          </div>
        </section>

        <section className="md-paper md-card-grid min-h-[500px] py-12 md:py-16">
          <div className="container">
            <div className="mb-8 flex flex-col gap-4 border-b border-black/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="md-section-kicker">{categoryName ? `Categoria: ${categoryName}` : searchQuery ? `Busca: ${searchQuery}` : "Todos os produtos"}</p>
                  <h2 className="font-display mt-2 text-5xl font-black uppercase leading-[.8] tracking-[-.045em] md:text-6xl">{categoryName || (searchQuery ? "Resultados encontrados" : "Escolha o seu jogo")}</h2>
                </div>
              <p className="text-sm text-black/50">{processedProducts.total} produto{processedProducts.total !== 1 ? "s" : ""} encontrado{processedProducts.total !== 1 ? "s" : ""}</p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <Skeleton key={item} className="aspect-[4/5] rounded-none bg-black/10" />)}
              </div>
            ) : processedProducts.total > 0 ? (
              <>
                {processedProducts.primary.length > 0 && <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">{processedProducts.primary.map(renderProductCard)}</div>}
                {selectedCategory && processedProducts.suggestions.length > 0 && (
                  <div className="mt-14">
                    <div className="mb-8 flex items-center gap-4"><div className="h-px flex-1 bg-black/15" /><span className="font-display text-3xl font-black uppercase tracking-[-.03em] text-[#171717]">Outros produtos</span><div className="h-px flex-1 bg-black/15" /></div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-7 opacity-90 sm:grid-cols-3 lg:grid-cols-4">{processedProducts.suggestions.map((product, index) => renderProductCard(product, processedProducts.primary.length + index))}</div>
                  </div>
                )}
              </>
            ) : (
              <div className="border border-dashed border-black/25 bg-white/50 py-20 text-center">
                <Filter className="mx-auto h-8 w-8 text-[#ee3c2d]" />
                <p className="mt-4 text-sm text-black/55">Nenhum produto encontrado com estes filtros.</p>
                <Button onClick={clearFilters} className="mt-5 rounded-none bg-[#171717] text-[10px] font-black uppercase tracking-[.12em] text-white hover:bg-[#f5b721] hover:text-black">Limpar filtros <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
