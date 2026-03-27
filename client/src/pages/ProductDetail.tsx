import { useParams, useLocation, Link } from "wouter";
import { setSEOTags, addStructuredData, createProductSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { useCart } from "@/contexts/CartContext";
import { ArrowLeft, ShoppingCart, Star, Check, Truck, Package, Shield, RotateCcw, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";
import { toast } from "sonner";

export default function ProductDetail() {
  const { slug } = useParams();
  const [, setLocation] = useLocation();
  const { addItem } = useCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  
  const { data: product, isLoading } = trpc.products.getBySlug.useQuery(slug || "");
  const { data: categories } = trpc.categories.list.useQuery();

  const allImages = product ? [
    product.imageUrl,
    ...(product.additionalImages || [])
  ].filter(Boolean) : [];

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
    
    addItem({
      productId: product.id,
      productName: product.name,
      productPrice: product.price,
      productImage: product.imageUrl || undefined,
      gameName: categoryName,
      categoryType: product.categoryType,
      productSubtype: product.productSubtype || 'digital_game',
      shippingCost: product.shippingCost || 0,
      quantity,
    });
    
    toast.success("Produto adicionado ao carrinho!", {
      description: `${quantity}x ${product.name}`,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    setLocation("/carrinho");
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : null;
  };

  const nextImage = () => setSelectedImageIndex((prev) => (prev + 1) % allImages.length);
  const prevImage = () => setSelectedImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);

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
        <main className="flex-1 py-4 sm:py-8">
          <div className="container px-4 sm:px-6">
            <Skeleton className="h-8 w-32 mb-4 sm:mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 lg:gap-12">
              <Skeleton className="aspect-square rounded-lg" />
              <div className="space-y-4">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-40" />
                <Skeleton className="h-12 w-full" />
              </div>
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
        <main className="flex-1 py-4 sm:py-8">
          <div className="container px-4 sm:px-6 text-center py-8 sm:py-16">
            <h1 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">Produto não encontrado</h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">O produto que você procura não existe ou foi removido.</p>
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
  const discount = product.originalPrice && product.originalPrice > product.price 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-4 sm:py-8">
        <div className="container px-4 sm:px-6">
          {/* Breadcrumb - scrollable on mobile */}
          <nav className="mb-4 sm:mb-6 text-sm overflow-x-auto">
            <ol className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground whitespace-nowrap">
              <li><Link href="/"><span className="hover:text-primary transition-colors cursor-pointer">Início</span></Link></li>
              <li>/</li>
              <li><Link href="/produtos"><span className="hover:text-primary transition-colors cursor-pointer">Produtos</span></Link></li>
              {category && (
                <>
                  <li>/</li>
                  <li className="text-foreground truncate max-w-[80px] sm:max-w-none">{category.name}</li>
                </>
              )}
              <li>/</li>
              <li className="text-foreground truncate max-w-[100px] sm:max-w-none">{product.name}</li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 lg:gap-12">
            {/* Gallery */}
            <div className="space-y-3 sm:space-y-4">
              <div 
                className="relative aspect-square bg-muted rounded-lg overflow-hidden"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {allImages.length > 0 ? (
                  <>
                    <img
                      src={allImages[selectedImageIndex]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {allImages.length > 1 && (
                      <>
                        <button
                          onClick={prevImage}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all"
                          aria-label="Imagem anterior"
                        >
                          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all"
                          aria-label="Próxima imagem"
                        >
                          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                        {/* Dots indicator for mobile */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 sm:hidden">
                          {allImages.map((_, i) => (
                            <span
                              key={i}
                              className={`w-2 h-2 rounded-full transition-colors ${
                                i === selectedImageIndex ? "bg-white" : "bg-white/50"
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-muted-foreground">Sem imagem</p>
                  </div>
                )}
                
                {/* Badges */}
                <div className="absolute top-3 sm:top-4 left-3 sm:left-4 flex flex-col gap-1.5 sm:gap-2">
                  {discount > 0 && (
                    <Badge className="bg-destructive text-destructive-foreground text-xs">-{discount}%</Badge>
                  )}
                  {product.isFeatured === 1 && (
                    <Badge className="bg-accent text-accent-foreground text-xs">Destaque</Badge>
                  )}
                  {isPhysical && (
                    <Badge variant="outline" className="bg-white/90 text-xs">
                      <Package className="h-3 w-3 mr-1" />
                      Físico
                    </Badge>
                  )}
                </div>
              </div>

              {/* Thumbnails - hidden on very small screens, shown as scrollable */}
              {allImages.length > 1 && (
                <div className="hidden sm:flex gap-2 overflow-x-auto pb-2">
                  {allImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border-2 transition-colors ${
                        selectedImageIndex === index ? "border-primary" : "border-transparent hover:border-muted-foreground"
                      }`}
                    >
                      <img src={image} alt={`${product.name} - ${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Video Player */}
              {videoEmbedUrl && (
                <Card>
                  <CardContent className="p-3 sm:p-4">
                    <div className="aspect-video rounded-lg overflow-hidden">
                      <iframe
                        src={videoEmbedUrl}
                        title={`Vídeo de ${product.name}`}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Product Info */}
            <div>
              {/* Category */}
              {category && (
                <Link href={`/produtos?categoria=${category.slug || category.id}`}>
                  <Badge variant="outline" className="mb-3 sm:mb-4 cursor-pointer hover:bg-muted text-xs sm:text-sm">
                    {category.name}
                  </Badge>
                </Link>
              )}

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2 sm:mb-3">{product.name}</h1>
              
              {product.shortDescription && (
                <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">{product.shortDescription}</p>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-2 sm:gap-3 mb-4 sm:mb-6">
                <span className="text-2xl sm:text-3xl font-bold text-primary">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-base sm:text-lg text-muted-foreground line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>

              {/* Bonus Badge */}
              {product.bonus && (
                <Badge variant="secondary" className="mb-3 sm:mb-4">
                  <Star className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  {product.bonus}
                </Badge>
              )}

              {/* Shipping Information */}
              {isPhysical && (
                <div className="flex items-center gap-2 text-green-600 mb-4 sm:mb-6">
                  <Truck className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="text-sm sm:text-base font-medium">
                    {isFreeShipping ? 'Frete Grátis!' : `Frete: ${formatPrice(product.shippingCost)}`}
                  </span>
                </div>
              )}

              {/* Quantity */}
              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium mb-2">Quantidade</label>
                <div className="flex items-center gap-3">
                  <div className="flex items-center border rounded-md">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="p-2 hover:bg-muted transition-colors"
                      aria-label="Diminuir quantidade"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 sm:w-12 text-center font-medium text-sm sm:text-base">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="p-2 hover:bg-muted transition-colors"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Actions - stack on mobile */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-6 sm:mb-8">
                <Button
                  size="lg"
                  className="flex-1 text-sm sm:text-base"
                  onClick={handleBuyNow}
                >
                  Comprar Agora
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 gap-2 text-sm sm:text-base"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
                  Adicionar ao Carrinho
                </Button>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-2 sm:gap-4 py-4 sm:py-6 border-t border-b border-border">
                <div className="text-center">
                  <Truck className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-primary" />
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                    {isPhysical ? 'Entrega rápida' : 'Entrega instantânea'}
                  </p>
                </div>
                <div className="text-center">
                  <Shield className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-primary" />
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Compra segura</p>
                </div>
                <div className="text-center">
                  <RotateCcw className="h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2 text-primary" />
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Suporte 24/7</p>
                </div>
              </div>

              {/* SKU */}
              {product.sku && (
                <p className="text-xs sm:text-sm text-muted-foreground mt-3 sm:mt-4">
                  SKU: {product.sku}
                </p>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="description" className="mt-8 sm:mt-12">
            <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 overflow-x-auto">
              <TabsTrigger
                value="description"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Descrição
              </TabsTrigger>
              <TabsTrigger
                value="details"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Detalhes
              </TabsTrigger>
              <TabsTrigger
                value="payment"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-3 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm whitespace-nowrap"
              >
                Pagamento
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="description" className="py-4 sm:py-6">
              <div className="prose max-w-none">
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.description || "Sem descrição disponível."}
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="details" className="py-4 sm:py-6">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                {product.sku && (
                  <div>
                    <dt className="font-medium mb-1">SKU</dt>
                    <dd className="text-muted-foreground">{product.sku}</dd>
                  </div>
                )}
                {category && (
                  <div>
                    <dt className="font-medium mb-1">Categoria</dt>
                    <dd className="text-muted-foreground">{category.name}</dd>
                  </div>
                )}
                {product.subCategory && (
                  <div>
                    <dt className="font-medium mb-1">Subcategoria</dt>
                    <dd className="text-muted-foreground">{product.subCategory}</dd>
                  </div>
                )}
                <div>
                  <dt className="font-medium mb-1">Tipo</dt>
                  <dd className="text-muted-foreground">{isPhysical ? 'Produto Físico' : 'Produto Digital'}</dd>
                </div>
                {isPhysical && (
                  <div>
                    <dt className="font-medium mb-1">Frete</dt>
                    <dd className="text-muted-foreground">
                      {isFreeShipping ? 'Grátis' : formatPrice(product.shippingCost)}
                    </dd>
                  </div>
                )}
              </dl>
            </TabsContent>
            
            <TabsContent value="payment" className="py-4 sm:py-6">
              <h3 className="font-bold text-sm sm:text-base mb-3 sm:mb-4">Métodos de Pagamento Aceitos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border rounded-lg">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Express</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border rounded-lg">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">PayPay AO</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border rounded-lg">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Unitel Money</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border rounded-lg">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Transferência Bancária (IBAN)</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 sm:p-3 border rounded-lg">
                  <Check className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Pagamento Presencial</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-4 sm:mt-6">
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
