import { useParams, useLocation, Link } from "wouter";
import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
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

  // Combinar imagem principal com imagens adicionais
  const allImages = product ? [
    product.imageUrl,
    ...(product.additionalImages || [])
  ].filter(Boolean) : [];

  useEffect(() => {
    if (product) {
      document.title = `${product.name} - Morasio Digital`;
      
      // Atualizar meta tags para SEO e Open Graph (para compartilhamento)
      const description = product.shortDescription || product.description || `Compre ${product.name} na Morasio Digital.`;
      const imageUrl = product.imageUrl || '';
      const url = window.location.href;

      // Helper function to create/update meta tags
      const updateMeta = (property: string, content: string, isOg: boolean = false) => {
        const selector = isOg ? `meta[property="${property}"]` : `meta[name="${property}"]`;
        let meta = document.querySelector(selector);
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute(isOg ? 'property' : 'name', property);
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', content);
      };

      updateMeta('description', description);
      updateMeta('og:title', product.name, true);
      updateMeta('og:description', description, true);
      updateMeta('og:url', url, true);
      updateMeta('og:type', 'product', true);
      if (imageUrl) {
        updateMeta('og:image', imageUrl, true);
      }
    } else {
      document.title = "Detalhes do Produto - Morasio Digital";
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

  // Função para extrair ID do vídeo do YouTube
  const getYouTubeEmbedUrl = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : null;
  };

  const nextImage = () => setSelectedImageIndex((prev) => (prev + 1) % allImages.length);
  const prevImage = () => setSelectedImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-8">
          <div className="container">
            <Skeleton className="h-8 w-32 mb-8" />
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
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
        <main className="flex-1 py-8">
          <div className="container text-center py-16">
            <h1 className="text-2xl font-bold mb-4">Produto não encontrado</h1>
            <p className="text-muted-foreground mb-6">O produto que você procura não existe ou foi removido.</p>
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
      
      <main className="flex-1 py-8">
        <div className="container">
          {/* Breadcrumb */}
          <nav className="mb-6 text-sm">
            <ol className="flex items-center gap-2 text-muted-foreground">
              <li><Link href="/"><span className="hover:text-primary transition-colors cursor-pointer">Início</span></Link></li>
              <li>/</li>
              <li><Link href="/produtos"><span className="hover:text-primary transition-colors cursor-pointer">Produtos</span></Link></li>
              {category && (
                <>
                  <li>/</li>
                  <li className="text-foreground truncate">{category.name}</li>
                </>
              )}
              <li>/</li>
              <li className="text-foreground truncate">{product.name}</li>
            </ol>
          </nav>

          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Gallery */}
            <div className="space-y-4">
              <div className="relative aspect-square bg-muted rounded-lg overflow-hidden">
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
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all"
                          aria-label="Imagem anterior"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-md transition-all"
                          aria-label="Próxima imagem"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-muted-foreground">Sem imagem</p>
                  </div>
                )}
                
                {/* Badges */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  {discount > 0 && (
                    <Badge className="bg-destructive text-destructive-foreground">-{discount}%</Badge>
                  )}
                  {product.isFeatured === 1 && (
                    <Badge className="bg-accent text-accent-foreground">Destaque</Badge>
                  )}
                  {isPhysical && (
                    <Badge variant="outline" className="bg-white/90">
                      <Package className="h-3 w-3 mr-1" />
                      Físico
                    </Badge>
                  )}
                </div>
              </div>

              {/* Thumbnails */}
              {allImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {allImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-colors ${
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
                  <CardContent className="p-0">
                    <div className="relative pb-[56.25%] h-0 overflow-hidden rounded-lg">
                      <iframe
                        src={videoEmbedUrl}
                        title={`Vídeo de ${product.name}`}
                        className="absolute top-0 left-0 w-full h-full"
                        frameBorder="0"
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
              {category && (
                <p className="text-sm text-muted-foreground uppercase tracking-wide mb-2">
                  {category.name}
                </p>
              )}
              
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                {product.name}
              </h1>
              
              {product.shortDescription && (
                <p className="text-muted-foreground mb-6 leading-relaxed">{product.shortDescription}</p>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-3xl lg:text-4xl font-bold text-primary">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-lg text-muted-foreground line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>

              {/* Bonus Badge */}
              {product.bonus && (
                <Badge variant="secondary" className="mb-4">
                  <Star className="h-4 w-4 mr-1" />
                  {product.bonus}
                </Badge>
              )}

              {/* Shipping Information */}
              {isPhysical && (
                <div className="flex items-center gap-2 text-green-600 mb-6">
                  <Truck className="h-5 w-5" />
                  <span className="font-medium">
                    {isFreeShipping ? 'Frete Grátis!' : `Frete: ${formatPrice(product.shippingCost)}`}
                  </span>
                </div>
              )}

              {/* Quantity */}
              <div className="mb-6">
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
                    <span className="w-12 text-center font-medium">{quantity}</span>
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

              {/* Actions */}
              <div className="flex gap-3 mb-8">
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={handleBuyNow}
                >
                  Comprar Agora
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="h-5 w-5" />
                  Adicionar ao Carrinho
                </Button>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-4 py-6 border-t border-b border-border">
                <div className="text-center">
                  <Truck className="h-6 w-6 mx-auto mb-2 text-primary" />
                  <p className="text-xs text-muted-foreground">
                    {isPhysical ? 'Entrega rápida' : 'Entrega instantânea'}
                  </p>
                </div>
                <div className="text-center">
                  <Shield className="h-6 w-6 mx-auto mb-2 text-primary" />
                  <p className="text-xs text-muted-foreground">Compra segura</p>
                </div>
                <div className="text-center">
                  <RotateCcw className="h-6 w-6 mx-auto mb-2 text-primary" />
                  <p className="text-xs text-muted-foreground">Suporte 24/7</p>
                </div>
              </div>

              {/* SKU */}
              {product.sku && (
                <p className="text-sm text-muted-foreground mt-4">
                  SKU: {product.sku}
                </p>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="description" className="mt-12">
            <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0">
              <TabsTrigger
                value="description"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
              >
                Descrição
              </TabsTrigger>
              <TabsTrigger
                value="details"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
              >
                Detalhes
              </TabsTrigger>
              <TabsTrigger
                value="payment"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
              >
                Pagamento
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="description" className="py-6">
              <div className="prose max-w-none">
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.description || "Sem descrição disponível."}
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="details" className="py-6">
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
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
            
            <TabsContent value="payment" className="py-6">
              <h3 className="font-bold mb-4">Métodos de Pagamento Aceitos</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span>Express</span>
                </div>
                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span>PayPay AO</span>
                </div>
                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span>Unitel Money</span>
                </div>
                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span>Transferência Bancária (IBAN)</span>
                </div>
                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span>Pagamento Presencial</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-6">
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
