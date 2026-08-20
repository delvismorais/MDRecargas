import { useParams, useLocation, Link } from "wouter";
import { setSEOTags, addStructuredData, createProductSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { useState, useEffect, useRef, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatPrice, formatPriceOrConsultation, hasPublishedPrice, getWhatsAppLink, APP_TITLE } from "@/const";
import { useCart } from "@/contexts/CartContext";
import { ArrowLeft, ShoppingCart, Star, Check, Truck, Package, Shield, RotateCcw, ChevronLeft, ChevronRight, Minus, Plus, Layers, ArrowRight, Heart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ProductVariant } from "@/components/VariantSelector";
import VariantSelectorGGMAX from "@/components/VariantSelectorGGMAX";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";

export default function ProductDetail() {
  const { slug } = useParams();
  const [, setLocation] = useLocation();
  const { addItem, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: product, isLoading } = trpc.products.getBySlug.useQuery(slug || "");
  const { data: categories } = trpc.categories.list.useQuery();
  const favoritesQuery = trpc.favorites.listIds.useQuery(undefined, { enabled: isAuthenticated, staleTime: 60 * 1000 });
  const toggleFavoriteMutation = trpc.favorites.toggle.useMutation();
  const { data: variants = [] } = trpc.products.getVariants.useQuery(product?.id ?? 0, { enabled: !!product?.id });
  const activeVariants = variants.filter((variant: ProductVariant) => variant.isActive === 1);
  const hasVariants = activeVariants.length > 0;
  const allImages = product ? [product.imageUrl, ...(product.additionalImages || [])].filter(Boolean) as string[] : [];

  useEffect(() => {
    if (hasVariants && !selectedVariant) setSelectedVariant(activeVariants[0]);
  }, [hasVariants, activeVariants.length]);

  const stopAutoPlay = useCallback(() => {
    if (autoPlayRef.current) {
      clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }, []);

  const startAutoPlay = useCallback(() => {
    stopAutoPlay();
    if (allImages.length <= 1) return;
    autoPlayRef.current = setInterval(() => {
      setIsTransitioning(true);
      window.setTimeout(() => {
        setSelectedImageIndex((index) => (index + 1) % allImages.length);
        setIsTransitioning(false);
      }, 240);
    }, 3500);
  }, [allImages.length, stopAutoPlay]);

  useEffect(() => {
    startAutoPlay();
    return () => stopAutoPlay();
  }, [startAutoPlay, stopAutoPlay]);

  const goToImage = useCallback((index: number) => {
    stopAutoPlay();
    setIsTransitioning(true);
    window.setTimeout(() => {
      setSelectedImageIndex(index);
      setIsTransitioning(false);
      startAutoPlay();
    }, 220);
  }, [startAutoPlay, stopAutoPlay]);
  const nextImage = useCallback(() => goToImage((selectedImageIndex + 1) % allImages.length), [allImages.length, goToImage, selectedImageIndex]);
  const prevImage = useCallback(() => goToImage((selectedImageIndex - 1 + allImages.length) % allImages.length), [allImages.length, goToImage, selectedImageIndex]);

  useEffect(() => {
    if (!product) return;
    const description = product.shortDescription || product.description || `Compre ${product.name} na MD Recargas.`;
    setSEOTags({
      title: `${product.name} | ${APP_TITLE}`,
      description,
      image: product.imageUrl || DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: "product",
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), product.name, "recarga", "jogo"],
    });
    addStructuredData(createProductSchema({ name: product.name, description, price: hasPublishedPrice(product.price) ? product.price : undefined, image: product.imageUrl || DEFAULT_SEO_CONFIG.image }));
  }, [product]);

  const handleAddToCart = () => {
    if (!product) return;
    const categoryName = categories?.find((category: any) => category.id === product.categoryId)?.name || "Jogo";
    const effectiveName = hasVariants && selectedVariant ? `${product.name} — ${selectedVariant.name}` : product.name;
    const effectivePrice = hasVariants && selectedVariant ? selectedVariant.price : product.price;
    if (!hasPublishedPrice(effectivePrice)) {
      toast.info("Este produto está com preço sob consulta. Fale connosco pelo WhatsApp para confirmar disponibilidade.");
      return;
    }
    addItem({
      productId: product.id,
      variantId: hasVariants && selectedVariant ? selectedVariant.id : undefined,
      productName: effectiveName,
      productPrice: effectivePrice,
      productImage: product.imageUrl || undefined,
      gameName: categoryName,
      categoryType: product.categoryType,
      productSubtype: product.productSubtype || "digital_game",
      requiresPlayerId: product.requiresPlayerId || 0,
      shippingCost: product.shippingCost || 0,
      quantity,
    });
    toast.success("Produto adicionado ao carrinho!", { description: `${quantity}x ${effectiveName}` });
  };

  const handleBuyNow = () => {
    const effectivePrice = hasVariants && selectedVariant ? selectedVariant.price : product?.price;
    if (!hasPublishedPrice(effectivePrice)) {
      toast.info("Este produto está com preço sob consulta. Fale connosco pelo WhatsApp para confirmar disponibilidade.");
      return;
    }
    clearCart();
    window.setTimeout(() => {
      handleAddToCart();
      setLocation("/checkout");
    }, 100);
  };

  const handleFavorite = async () => {
    if (!isAuthenticated) {
      toast.info("Entre na sua conta para guardar produtos favoritos.");
      return;
    }
    if (!product) return;
    try {
      const result = await toggleFavoriteMutation.mutateAsync({ productId: product.id });
      await Promise.all([utils.favorites.listIds.invalidate(), utils.favorites.list.invalidate()]);
      toast.success(result.favorite ? "Produto guardado nos favoritos." : "Produto removido dos favoritos.");
    } catch (error: any) {
      toast.error(error.message || "Não foi possível atualizar os favoritos.");
    }
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    return match && match[2].length === 11 ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  if (isLoading) {
    return <div className="min-h-screen bg-[#f8f6f0]"><Header /><main className="container grid gap-8 py-10 md:grid-cols-2"><Skeleton className="aspect-square rounded-none bg-black/10" /><div className="space-y-5"><Skeleton className="h-5 w-28 bg-black/10" /><Skeleton className="h-16 w-4/5 bg-black/10" /><Skeleton className="h-10 w-1/3 bg-black/10" /><Skeleton className="h-14 w-full bg-black/10" /></div></main><Footer /></div>;
  }

  if (!product) {
    return <div className="min-h-screen bg-[#f8f6f0]"><Header /><main className="container flex min-h-[55vh] items-center justify-center py-12"><div className="max-w-md border border-black/15 bg-white p-8 text-center"><p className="md-section-kicker">Produto indisponível</p><h1 className="font-display mt-3 text-5xl font-black uppercase leading-none">Não encontramos<br />este produto.</h1><Button onClick={() => setLocation("/produtos")} className="mt-7 rounded-none bg-[#171717] text-[10px] font-black uppercase tracking-[.12em] text-white hover:bg-[#f5b721] hover:text-black">Voltar ao catálogo</Button></div></main><Footer /></div>;
  }

  const category = categories?.find((item: any) => item.id === product.categoryId);
  const isPhysical = product.categoryType === "physical";
  const isFreeShipping = product.shippingCost === 0;
  const effectivePrice = hasVariants && selectedVariant ? selectedVariant.price : product.price;
  const effectiveOriginalPrice = hasVariants && selectedVariant ? selectedVariant.originalPrice : product.originalPrice;
  const priceIsPublished = hasPublishedPrice(effectivePrice);
  const discount = priceIsPublished && effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice ? Math.round(((effectiveOriginalPrice - effectivePrice) / effectiveOriginalPrice) * 100) : 0;
  const videoEmbedUrl = product.videoUrl ? getYouTubeEmbedUrl(product.videoUrl) : null;
  const isFavorite = favoritesQuery.data?.includes(product.id) || false;

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main className="md-paper">
        <div className="container py-6 md:py-10">
          <nav className="mb-6 flex items-center gap-2 overflow-x-auto text-[10px] font-bold uppercase tracking-[.1em] text-black/45">
            <Link href="/" className="hover:text-[#ee3c2d]">Início</Link><span>/</span><Link href="/produtos" className="hover:text-[#ee3c2d]">Recargas</Link>
            {category && <><span>/</span><Link href={`/produtos?categoria=${category.slug || category.id}`} className="hover:text-[#ee3c2d]">{category.name}</Link></>}
            <span>/</span><span className="truncate text-black/70">{product.name}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(390px,.95fr)] lg:gap-14">
            <div>
              <div className="group relative aspect-square overflow-hidden border border-black/12 bg-[#e9e5da]">
                {allImages.length > 0 ? <img src={allImages[selectedImageIndex]} alt={`${product.name} — imagem ${selectedImageIndex + 1}`} className={`h-full w-full object-cover transition-all duration-300 ${isTransitioning ? "scale-95 opacity-0" : "scale-100 opacity-100"}`} /> : <div className="flex h-full items-center justify-center text-sm text-black/45">Sem imagem disponível</div>}
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                <div className="absolute left-4 top-4 flex flex-col gap-2">
                  {discount > 0 && <Badge className="rounded-none bg-[#ee3c2d] text-[10px] font-black uppercase tracking-[.1em] text-white hover:bg-[#ee3c2d]">-{discount}%</Badge>}
                  {product.isFeatured === 1 && <Badge className="rounded-none bg-[#f5b721] text-[10px] font-black uppercase tracking-[.1em] text-black hover:bg-[#f5b721]">Destaque</Badge>}
                  {isPhysical && <Badge className="rounded-none bg-[#171717] text-[10px] font-black uppercase tracking-[.1em] text-white hover:bg-[#171717]"><Package className="mr-1 h-3 w-3" /> Produto físico</Badge>}
                </div>
                {allImages.length > 1 && <>
                  <button onClick={prevImage} className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white text-black opacity-0 transition-opacity group-hover:opacity-100" aria-label="Imagem anterior"><ChevronLeft className="h-5 w-5" /></button>
                  <button onClick={nextImage} className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white text-black opacity-0 transition-opacity group-hover:opacity-100" aria-label="Próxima imagem"><ChevronRight className="h-5 w-5" /></button>
                  <span className="absolute bottom-3 right-3 bg-black/75 px-2 py-1 text-[10px] font-black text-white">{selectedImageIndex + 1} / {allImages.length}</span>
                </>}
              </div>
              {allImages.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{allImages.map((image, index) => <button key={image} onClick={() => goToImage(index)} className={`h-16 w-16 shrink-0 overflow-hidden border-2 ${selectedImageIndex === index ? "border-[#ee3c2d]" : "border-transparent opacity-65 hover:opacity-100"}`}><img src={image} alt={`Miniatura ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
              {videoEmbedUrl && <div className="mt-5 aspect-video overflow-hidden border border-black/15"><iframe src={videoEmbedUrl} className="h-full w-full" allowFullScreen title={`Vídeo de ${product.name}`} /></div>}
            </div>

            <div className="self-start border border-black/12 bg-[#fbfaf6] p-5 sm:p-7 lg:sticky lg:top-28">
              <div className="flex items-start justify-between gap-3"><Link href={`/produtos?categoria=${category?.slug || category?.id || ""}`} className="inline-flex bg-[#171717] px-2.5 py-1 text-[9px] font-black uppercase tracking-[.13em] text-[#f5b721]">{category?.name || "Recarga digital"}</Link><Button type="button" variant="outline" size="icon" onClick={handleFavorite} disabled={toggleFavoriteMutation.isPending} className={`h-9 w-9 rounded-none border-black/20 ${isFavorite ? "border-[#ee3c2d] bg-[#ee3c2d] text-white hover:bg-[#171717]" : "hover:border-[#ee3c2d] hover:text-[#ee3c2d]"}`} aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}><Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} /></Button></div>
              <h1 className="font-display mt-5 text-5xl font-black uppercase leading-[.78] tracking-[-.045em] text-[#171717] sm:text-6xl">{product.name}</h1>
              {product.shortDescription && <p className="mt-5 text-sm leading-7 text-black/60">{product.shortDescription}</p>}

              <div className="mt-6 border-y border-black/12 py-5">
                <p className="text-[10px] font-black uppercase tracking-[.14em] text-black/40">Preço {hasVariants ? "a partir de" : ""}</p>
                <div className="mt-2 flex flex-wrap items-end gap-3"><span className={`font-display text-5xl font-black tracking-[-.04em] ${priceIsPublished ? "text-[#ee3c2d]" : "text-black/55"}`}>{formatPriceOrConsultation(effectivePrice)}</span>{priceIsPublished && effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice && <span className="mb-1 text-sm text-black/35 line-through">{formatPrice(effectiveOriginalPrice)}</span>}</div>
                {!priceIsPublished && <a href={getWhatsAppLink(`Olá, gostaria de consultar a disponibilidade e o preço de ${product.name}.`)} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs font-bold text-[#ee3c2d] underline-offset-4 hover:underline">Consultar pelo WhatsApp</a>}
              </div>

              {hasVariants && <div className="mt-6"><div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[.12em] text-[#171717]"><Layers className="h-4 w-4 text-[#ee3c2d]" /> Escolha a opção</div><VariantSelectorGGMAX variants={activeVariants.map((variant: any) => ({ id: variant.id, name: variant.name, sku: variant.sku, price: variant.price, originalPrice: variant.originalPrice, description: variant.description }))} selectedVariantId={selectedVariant?.id ?? undefined} onSelectVariant={(variant) => setSelectedVariant(activeVariants.find((item: any) => item.id === variant.id) || null)} productName={product.name} />{selectedVariant?.description && <p className="mt-2 text-xs leading-5 text-black/55">{selectedVariant.description}</p>}</div>}

              {product.bonus && <Badge className="mt-5 rounded-none border-0 bg-[#f5b721]/30 text-[10px] font-black uppercase tracking-[.08em] text-black hover:bg-[#f5b721]/30"><Star className="mr-1 h-3.5 w-3.5 fill-current" /> {product.bonus}</Badge>}
              {isPhysical && <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#24824d]"><Truck className="h-4 w-4" />{isFreeShipping ? "Frete grátis" : `Frete: ${formatPrice(product.shippingCost)}`}</p>}

              <div className="mt-6 flex items-center justify-between border-t border-black/12 pt-5"><span className="text-[10px] font-black uppercase tracking-[.12em] text-black/55">Quantidade</span><div className="flex items-center border border-black/20"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-2.5 hover:bg-black/5" aria-label="Diminuir quantidade"><Minus className="h-4 w-4" /></button><span className="w-9 text-center text-sm font-black">{quantity}</span><button onClick={() => setQuantity(quantity + 1)} className="p-2.5 hover:bg-black/5" aria-label="Aumentar quantidade"><Plus className="h-4 w-4" /></button></div></div>

              <RecarguinhaHint compact pose="welcome" message={RECARGUINHA_PHRASES.product} className="mx-auto mt-8" />

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Button onClick={handleBuyNow} disabled={!priceIsPublished} className="md-gold-button h-14 rounded-none text-[10px] font-black uppercase tracking-[.13em]">Comprar agora <ArrowRight className="ml-2 h-4 w-4" /></Button>
                <Button onClick={handleAddToCart} disabled={!priceIsPublished} className="h-14 rounded-none bg-[#171717] text-[10px] font-black uppercase tracking-[.13em] text-white hover:bg-[#ee3c2d]"><ShoppingCart className="mr-2 h-4 w-4" /> Adicionar</Button>
              </div>

              <div className="mt-7 grid grid-cols-3 border-t border-black/12 pt-5 text-center"><div><Truck className="mx-auto h-5 w-5 text-[#ee3c2d]" /><p className="mt-2 text-[9px] font-bold uppercase leading-4 text-black/55">{isPhysical ? "Entrega rápida" : "Entrega instantânea"}</p></div><div><Shield className="mx-auto h-5 w-5 text-[#ee3c2d]" /><p className="mt-2 text-[9px] font-bold uppercase leading-4 text-black/55">Compra segura</p></div><div><RotateCcw className="mx-auto h-5 w-5 text-[#ee3c2d]" /><p className="mt-2 text-[9px] font-bold uppercase leading-4 text-black/55">Suporte 24/7</p></div></div>
            </div>
          </div>

          <Tabs defaultValue="description" className="mt-12 border-t border-black/15 pt-7 md:mt-16">
            <TabsList className="h-auto w-full justify-start gap-4 overflow-x-auto rounded-none bg-transparent p-0"><TabsTrigger value="description" className="rounded-none border-b-2 border-transparent px-0 pb-3 text-[10px] font-black uppercase tracking-[.13em] text-black/45 data-[state=active]:border-[#ee3c2d] data-[state=active]:bg-transparent data-[state=active]:text-black">Descrição</TabsTrigger><TabsTrigger value="details" className="rounded-none border-b-2 border-transparent px-0 pb-3 text-[10px] font-black uppercase tracking-[.13em] text-black/45 data-[state=active]:border-[#ee3c2d] data-[state=active]:bg-transparent data-[state=active]:text-black">Detalhes</TabsTrigger><TabsTrigger value="payment" className="rounded-none border-b-2 border-transparent px-0 pb-3 text-[10px] font-black uppercase tracking-[.13em] text-black/45 data-[state=active]:border-[#ee3c2d] data-[state=active]:bg-transparent data-[state=active]:text-black">Pagamento</TabsTrigger></TabsList>
            <TabsContent value="description" className="max-w-4xl py-6 text-sm leading-8 text-black/65 whitespace-pre-line">{product.description || "Sem descrição disponível."}</TabsContent>
            <TabsContent value="details" className="py-6"><dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{product.sku && <div className="border-l-2 border-[#f5b721] pl-3"><dt className="text-[10px] font-black uppercase tracking-[.12em] text-black/40">SKU</dt><dd className="mt-1 text-sm font-semibold">{product.sku}</dd></div>}{category && <div className="border-l-2 border-[#f5b721] pl-3"><dt className="text-[10px] font-black uppercase tracking-[.12em] text-black/40">Categoria</dt><dd className="mt-1 text-sm font-semibold">{category.name}</dd></div>}{product.subCategory && <div className="border-l-2 border-[#f5b721] pl-3"><dt className="text-[10px] font-black uppercase tracking-[.12em] text-black/40">Subcategoria</dt><dd className="mt-1 text-sm font-semibold">{product.subCategory}</dd></div>}<div className="border-l-2 border-[#f5b721] pl-3"><dt className="text-[10px] font-black uppercase tracking-[.12em] text-black/40">Tipo</dt><dd className="mt-1 text-sm font-semibold">{isPhysical ? "Produto físico" : "Produto digital"}</dd></div></dl></TabsContent>
            <TabsContent value="payment" className="py-6"><p className="mb-4 text-sm text-black/65">Escolha o método de pagamento que preferir no checkout.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Express", "PayPay AO", "Unitel Money", "Transferência Bancária", "Pagamento Presencial"].map((method) => <div key={method} className="flex items-center gap-2 border border-black/12 bg-white/60 p-3 text-sm font-semibold"><Check className="h-4 w-4 text-[#24824d]" />{method}</div>)}</div></TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}
