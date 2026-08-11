import { useParams, useLocation, Link } from "wouter";
import { setSEOTags, addStructuredData, createProductSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { useState, useEffect, useRef, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { useCart } from "@/contexts/CartContext";
import { ArrowLeft, ShoppingCart, Star, Check, Truck, Package, Shield, RotateCcw, ChevronLeft, ChevronRight, Minus, Plus, Layers } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import VariantSelector, { ProductVariant } from "@/components/VariantSelector";
import VariantSelectorGGMAX from "@/components/VariantSelectorGGMAX";

export default function ProductDetail() {
  const { slug } = useParams();
  const [, setLocation] = useLocation();
  const { addItem, clearCart } = useCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  const { data: product, isLoading } = trpc.products.getBySlug.useQuery(slug || "");
  const { data: categories } = trpc.categories.list.useQuery();
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);

  // Fetch variants for this product
  const { data: variants = [] } = trpc.products.getVariants.useQuery(
    product?.id ?? 0,
    { enabled: !!product?.id }
  );
  const activeVariants = variants.filter((v: ProductVariant) => v.isActive === 1);
  const hasVariants = activeVariants.length > 0;

  // Auto-select first variant when variants load
  useEffect(() => {
    if (hasVariants && !selectedVariant) {
      setSelectedVariant(activeVariants[0]);
    }
  }, [hasVariants, activeVariants.length]);

  const allImages = product ? [
    product.imageUrl,
    ...(product.additionalImages || [])
  ].filter(Boolean) : [];

  // Auto-carousel: rotate images every 3 seconds
  const startAutoPlay = useCallback(() => {
    if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    if (allImages.length <= 1) return;
    autoPlayRef.current = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setSelectedImageIndex((prev) => (prev + 1) % allImages.length);
        setIsTransitioning(false);
      }, 300);
    }, 3000);
  }, [allImages.length]);

  const stopAutoPlay = useCallback(() => {
    if (autoPlayRef.current) {
      clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }, []);

  useEffect(() => {
    startAutoPlay();
    return () => stopAutoPlay();
  }, [startAutoPlay, stopAutoPlay]);

  // Reset auto-play on manual navigation
  const goToImage = useCallback((index: number) => {
    stopAutoPlay();
    setIsTransitioning(true);
    setTimeout(() => {
      setSelectedImageIndex(index);
      setIsTransitioning(false);
      startAutoPlay();
    }, 300);
  }, [stopAutoPlay, startAutoPlay]);

  const nextImage = useCallback(() => {
    goToImage((selectedImageIndex + 1) % allImages.length);
  }, [goToImage, selectedImageIndex, allImages.length]);

  const prevImage = useCallback(() => {
    goToImage((selectedImageIndex - 1 + allImages.length) % allImages.length);
  }, [goToImage, selectedImageIndex, allImages.length]);

  useEffect(() => {
    if (product) {
      const productDescription = product.shortDescription || product.description || `Compre ${product.name} na Morasio Digital.`;
      const productImageUrl = product.imageUrl || DEFAULT_SEO_CONFIG.image;
      const productUrl = window.location.href;
      const productKeywords = [...(DEFAULT_SEO_CONFIG.keywords || []), product.name, category?.name || "", "recarga", "jogo"].filter(Boolean);

      setSEOTags({
        title: `${product.name} - ${APP_TITLE}`,
        description: productDescription,
        image: productImageUrl,
        url: productUrl,
        type: 'product',
        keywords: productKeywords,
      });

      addStructuredData(createProductSchema({
        name: product.name,
        description: productDescription,
        price: product.price,
        image: productImageUrl,
      }));
    } else {
      setSEOTags(DEFAULT_SEO_CONFIG);
    }
  }, [product]);

  const handleAddToCart = () => {
    if (!product) return;
    
    const categoryName = categories?.find((c: any) => c.id === product.categoryId)?.name || "Jogo";
    
    // Use variant data if a variant is selected, otherwise use product data
    const effectiveName = hasVariants && selectedVariant
      ? `${product.name} — ${selectedVariant.name}`
      : product.name;
    const effectivePrice = hasVariants && selectedVariant
      ? selectedVariant.price
      : product.price;
    
    addItem({
      productId: product.id,
      productName: effectiveName,
      productPrice: effectivePrice,
      productImage: product.imageUrl || undefined,
      gameName: categoryName,
      categoryType: product.categoryType,
      productSubtype: product.productSubtype || 'digital_game',
      shippingCost: product.shippingCost || 0,
      quantity,
    });
    
    toast.success("Produto adicionado ao carrinho!", {
      description: `${quantity}x ${effectiveName}`,
    });
  };

  const handleBuyNow = () => {
    // Limpa o carrinho antes de adicionar o novo item para "Comprar Agora"
    // Isso garante que apenas o item atual seja comprado, resolvendo o bug do item fantasma
    clearCart();
    
    // Pequeno delay para garantir que o estado do carrinho foi limpo antes de adicionar
    setTimeout(() => {
      handleAddToCart();
      setLocation("/checkout"); // Vai direto para o checkout para agilizar
    }, 100);
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : null;
  };

  // Touch swipe support
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) nextImage();
      else prevImage();
    }
    setTouchStart(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-3 sm:px-4 py-4 sm:py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <Skeleton className="aspect-square rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-1/3" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-3 sm:px-4 py-8 sm:py-16 text-center">
          <div className="max-w-md mx-auto">
            <h1 className="text-xl sm:text-2xl font-bold mb-4">Produto não encontrado</h1>
            <p className="text-slate-500 mb-6">O produto que você procura não existe ou foi removido.</p>
            <Button onClick={() => setLocation("/produtos")}>
              Voltar para Produtos
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isPhysical = product.categoryType === 'physical';
  const isFreeShipping = product.shippingCost === 0;
  const videoEmbedUrl = product.videoUrl ? getYouTubeEmbedUrl(product.videoUrl) : null;
  const category = categories?.find((c: any) => c.id === product.categoryId);

  // Effective price: use selected variant if available
  const effectivePrice = hasVariants && selectedVariant ? selectedVariant.price : product.price;
  const effectiveOriginalPrice = hasVariants && selectedVariant ? selectedVariant.originalPrice : product.originalPrice;

  const discount = effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice 
    ? Math.round(((effectiveOriginalPrice - effectivePrice) / effectiveOriginalPrice) * 100) 
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      <Header />

      <main className="flex-1 bg-slate-950">
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">

          {/* Breadcrumb */}
          <nav className="mb-4 sm:mb-6 overflow-x-auto">
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-400 whitespace-nowrap">
              <Link href="/"><span className="hover:text-white cursor-pointer">Início</span></Link>
              <span>/</span>
              <Link href="/produtos"><span className="hover:text-white cursor-pointer">Produtos</span></Link>
              {category && (
                <>
                  <span>/</span>
                  <Link href={`/produtos?categoria=${category.slug || category.id}`}>
                    <span className="hover:text-white cursor-pointer">{category.name}</span>
                  </Link>
                </>
              )}
              <span>/</span>
              <span className="text-white font-medium truncate max-w-[150px] sm:max-w-none">{product.name}</span>
            </div>
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 lg:gap-12">

            {/* ========== Gallery with Auto-Carousel ========== */}
            <div className="space-y-3 sm:space-y-4">
              <div
                className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-800 group"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {allImages.length > 0 ? (
                  <>
                    <img
                      src={allImages[selectedImageIndex]}
                      alt={`${product.name} - Imagem ${selectedImageIndex + 1}`}
                      className={`w-full h-full object-cover transition-all duration-500 ease-in-out ${
                        isTransitioning
                          ? "opacity-0 scale-95"
                          : "opacity-100 scale-100"
                      }`}
                    />
                    {allImages.length > 1 && (
                      <>
                        <button
                          onClick={prevImage}
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-red-600/80 hover:bg-red-700 text-white rounded-full p-1.5 sm:p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          aria-label="Imagem anterior"
                        >
                          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-red-600/80 hover:bg-red-700 text-white rounded-full p-1.5 sm:p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          aria-label="Próxima imagem"
                        >
                          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>

                        {/* Dots / progress indicator */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {allImages.map((_, i) => (
                            <button
                              key={i}
                              onClick={() => goToImage(i)}
                              className={`rounded-full transition-all duration-300 ${
                                selectedImageIndex === i
                                  ? "w-6 h-2 bg-white"
                                  : "w-2 h-2 bg-white/50 hover:bg-white/80"
                              }`}
                              aria-label={`Ir para imagem ${i + 1}`}
                            />
                          ))}
                        </div>

                        {/* Image counter */}
                        <div className="absolute top-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                          {selectedImageIndex + 1} / {allImages.length}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-slate-300">Sem imagem</p>
                  </div>
                )}

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                  {discount > 0 && (
                    <Badge className="bg-red-500 hover:bg-red-600 text-white text-xs">-{discount}%</Badge>
                  )}
                  {product.isFeatured === 1 && (
                    <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white text-xs">Destaque</Badge>
                  )}
                  {isPhysical && (
                    <Badge className="text-xs bg-slate-700 text-white border border-slate-500">
                      <Package className="h-3 w-3 mr-1" />
                      Físico
                    </Badge>
                  )}
                </div>
              </div>

              {/* Thumbnails */}
              {allImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => goToImage(index)}
                      className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border-2 transition-all duration-300 ${
                        selectedImageIndex === index
                          ? "border-primary ring-2 ring-primary/30 scale-105"
                          : "border-transparent hover:border-muted-foreground opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={image} alt={`Miniatura ${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Video Player */}
              {videoEmbedUrl && (
                <Card>
                  <CardContent className="p-0">
                    <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
                      <iframe
                        src={videoEmbedUrl}
                        className="absolute inset-0 w-full h-full rounded-lg"
                        allowFullScreen
                        title={`Vídeo de ${product.name}`}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* ========== Product Info ========== */}
            <div>
              {category && (
                <Link href={`/produtos?categoria=${category.slug || category.id}`}>
                  <Badge variant="outline" className="mb-3 sm:mb-4 cursor-pointer text-xs sm:text-sm text-white border-slate-500 bg-slate-800 hover:bg-slate-700">
                    {category.name}
                  </Badge>
                </Link>
              )}

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2 sm:mb-3 text-white">{product.name}</h1>
              
              {product.shortDescription && (
                <p className="text-sm sm:text-base mb-4 sm:mb-6 text-slate-200">{product.shortDescription}</p>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-2 sm:gap-3 mb-4 sm:mb-6">
                <span className="text-2xl sm:text-3xl font-bold text-red-500">
                  {formatPrice(effectivePrice)}
                </span>
                {effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice && (
                  <span className="text-base sm:text-lg line-through text-slate-400">
                    {formatPrice(effectiveOriginalPrice)}
                  </span>
                )}
              </div>

              {/* Variant Selector */}
              {hasVariants && (
                <div className="mb-4 sm:mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Layers className="h-4 w-4 text-red-500" />
                    <label className="text-sm font-semibold text-white">Escolha uma opção:</label>
                  </div>
                  <VariantSelectorGGMAX
                    variants={activeVariants.map((v: any) => ({
                      id: v.id,
                      name: v.name,
                      sku: v.sku,
                      price: v.price,
                      originalPrice: v.originalPrice,
                      description: v.description,
                    }))}
                    selectedVariantId={selectedVariant?.id ?? undefined}
                    onSelectVariant={(variant) => {
                      const fullVariant = activeVariants.find((v: any) => v.id === variant.id);
                      setSelectedVariant(fullVariant);
                    }}
                    productName={product.name}
                  />
                  {selectedVariant?.description && (
                    <p className="mt-2 text-xs text-slate-300">{selectedVariant.description}</p>
                  )}
                  {selectedVariant?.sku && (
                    <p className="mt-1 text-xs text-slate-300">SKU: <span className="font-mono text-white">{selectedVariant.sku}</span></p>
                  )}
                </div>
              )}

              {/* Bonus Badge */}
              {product.bonus && (
                <Badge className="mb-3 sm:mb-4 bg-slate-700 text-white border border-slate-500">
                  <Star className="h-3 w-3 sm:h-4 sm:w-4 mr-1 text-yellow-400" />
                  {product.bonus}
                </Badge>
              )}

              {/* Shipping Information */}
              {isPhysical && (
                <div className="flex items-center gap-2 text-green-400 mb-4 sm:mb-6">
                  <Truck className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="text-sm sm:text-base font-medium">
                    {isFreeShipping ? 'Frete Grátis!' : `Frete: ${formatPrice(product.shippingCost)}`}
                  </span>
                </div>
              )}

              {/* Quantity */}
              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium mb-2 text-white">Quantidade</label>
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-600 bg-slate-800 rounded-md text-white">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="p-2 hover:bg-slate-700 transition-colors text-white"
                      aria-label="Diminuir quantidade"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 sm:w-12 text-center font-medium text-sm sm:text-base">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="p-2 hover:bg-slate-700 transition-colors text-white"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* ========== IMPROVED ACTION BUTTONS ========== */}
              <div className="flex flex-col gap-3 mb-6 sm:mb-8">
                <Button
                  size="lg"
                  className="w-full h-14 sm:h-16 text-base sm:text-lg font-bold rounded-lg
                             bg-red-600 hover:bg-red-700 text-white
                             shadow-lg shadow-red-600/25
                             transition-all duration-300 ease-out
                             hover:shadow-xl hover:shadow-red-600/40
                             active:scale-[0.98] active:shadow-md
                             uppercase tracking-wide"
                  onClick={handleBuyNow}
                >
                  Comprar Agora
                </Button>
                <Button
                  size="lg"
                  className="w-full h-14 sm:h-16 gap-2.5 text-base sm:text-lg font-bold rounded-lg
                             bg-slate-700 hover:bg-slate-600 text-white border-2 border-red-600
                             transition-all duration-300 ease-out
                             hover:shadow-lg hover:shadow-red-600/30
                             active:scale-[0.98] active:shadow-sm
                             uppercase tracking-wide"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-300" />
                  Adicionar ao Carrinho
                </Button>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-2 sm:gap-4 py-4 sm:py-6 border-t border-b border-slate-700">
                <div className="text-center">
                  <Truck className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-red-500" />
                  <p className="text-[10px] sm:text-xs text-slate-300">
                    {isPhysical ? 'Entrega rápida' : 'Entrega instantânea'}
                  </p>
                </div>
                <div className="text-center">
                  <Shield className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-red-500" />
                  <p className="text-[10px] sm:text-xs text-slate-300">Compra segura</p>
                </div>
                <div className="text-center">
                  <RotateCcw className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-red-500" />
                  <p className="text-[10px] sm:text-xs text-slate-300">Suporte 24/7</p>
                </div>
              </div>

              {/* SKU */}
              {product.sku && (
                <p className="text-xs sm:text-sm text-slate-300 mt-3 sm:mt-4">
                  SKU: {product.sku}
                </p>
              )}
            </div>
          </div>

              {/* Tabs */}
          <Tabs defaultValue="description" className="mt-8 sm:mt-12 text-slate-200">
            <TabsList className="w-full justify-start border-b border-slate-700 rounded-none bg-transparent h-auto p-0 overflow-x-auto">
              <TabsTrigger
                value="description"
                className="rounded-none border-b-2 border-transparent text-slate-300 data-[state=active]:border-red-500 data-[state=active]:text-white data-[state=active]:bg-transparent hover:text-white px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Descrição
              </TabsTrigger>
              <TabsTrigger
                value="details"
                className="rounded-none border-b-2 border-transparent text-slate-300 data-[state=active]:border-red-500 data-[state=active]:text-white data-[state=active]:bg-transparent hover:text-white px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Detalhes
              </TabsTrigger>
              <TabsTrigger
                value="payment"
                className="rounded-none border-b-2 border-transparent text-slate-300 data-[state=active]:border-red-500 data-[state=active]:text-white data-[state=active]:bg-transparent hover:text-white px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Pagamento
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="description" className="py-4 sm:py-6 text-slate-200">
              <div className="max-w-none">
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line">
                  {product.description || "Sem descrição disponível."}
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="details" className="py-4 sm:py-6 text-slate-200">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                {product.sku && (
                  <div>
                    <dt className="font-medium mb-1 text-white">SKU</dt>
                    <dd className="text-slate-200">{product.sku}</dd>
                  </div>
                )}
                {category && (
                  <div>
                    <dt className="font-medium mb-1 text-white">Categoria</dt>
                    <dd className="text-slate-200">{category.name}</dd>
                  </div>
                )}
                {product.subCategory && (
                  <div>
                    <dt className="font-medium mb-1 text-white">Subcategoria</dt>
                    <dd className="text-slate-200">{product.subCategory}</dd>
                  </div>
                )}
                <div>
                  <dt className="font-medium mb-1 text-white">Tipo</dt>
                  <dd className="text-slate-200">{isPhysical ? 'Produto Físico' : 'Produto Digital'}</dd>
                </div>
                {isPhysical && (
                  <div>
                    <dt className="font-medium mb-1 text-white">Frete</dt>
                    <dd className="text-slate-200">
                      {isFreeShipping ? 'Grátis' : formatPrice(product.shippingCost)}
                    </dd>
                  </div>
                )}
              </dl>
            </TabsContent>
            
            <TabsContent value="payment" className="py-4 sm:py-6 text-slate-200">
              <h3 className="font-bold text-sm sm:text-base mb-3 sm:mb-4 text-white">Métodos de Pagamento Aceitos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border border-slate-600 bg-slate-800/80 rounded-lg text-white">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm">Express</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border border-slate-600 bg-slate-800/80 rounded-lg text-white">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm">PayPay AO</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border border-slate-600 bg-slate-800/80 rounded-lg text-white">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm">Unitel Money</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border border-slate-600 bg-slate-800/80 rounded-lg text-white">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm">Transferência Bancária (IBAN)</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border border-slate-600 bg-slate-800/80 rounded-lg text-white">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                  <span className="text-sm">Pagamento Presencial</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-4 sm:mt-6">
                {isPhysical 
                  ? 'Produto será enviado após confirmação do pagamento'
                  : 'Entrega instantânea após confirmação do pagamento'
                }
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
}
