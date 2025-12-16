import { useParams, useLocation } from "wouter";
import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { useCart } from "@/contexts/CartContext";
import { ArrowLeft, ShoppingCart, Star, Check, Truck, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";
import { toast } from "sonner";

export default function ProductDetail() {
  const { slug } = useParams();
  const [, setLocation] = useLocation();
  const { addItem } = useCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  const { data: product, isLoading } = trpc.products.getBySlug.useQuery(slug || "");
  const { data: category } = trpc.categories.list.useQuery();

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
    
    const categoryName = category?.find((c: any) => c.id === product.categoryId)?.name || "Jogo";
    
    addItem({
      productId: product.id,
      productName: product.name,
      productPrice: product.price,
      productImage: product.imageUrl || undefined,
      gameName: categoryName,
      categoryType: product.categoryType,
      shippingCost: product.shippingCost || 0,
    });
    
    toast.success("Produto adicionado ao carrinho!", {
      description: product.name,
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-12">
          <div className="container">
            <Skeleton className="h-8 w-32 mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <Skeleton className="h-96 w-full" />
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-32 w-full" />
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
        <main className="flex-1 py-12">
          <div className="container text-center">
            <h1 className="text-2xl font-bold mb-4">Produto não encontrado</h1>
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

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-12">
        <div className="container">
          <Button
            variant="ghost"
            className="mb-8 gap-2"
            onClick={() => setLocation("/produtos")}
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Produtos
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Product Images Gallery */}
            <div className="space-y-4">
              <Card>
                <CardContent className="p-0">
                  {allImages.length > 0 ? (
                    <img
                      src={allImages[selectedImageIndex]}
                      alt={product.name}
                      className="w-full h-auto rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-full h-96 bg-muted rounded-lg flex items-center justify-center">
                      <p className="text-muted-foreground">Sem imagem</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Image Thumbnails */}
              {allImages.length > 1 && (
                <div className="grid grid-cols-5 gap-2">
                  {allImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImageIndex === index
                          ? 'border-primary ring-2 ring-primary'
                          : 'border-transparent hover:border-muted-foreground'
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${product.name} - Imagem ${index + 1}`}
                        className="w-full h-20 object-cover"
                      />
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
            <div className="space-y-6">
              <div>
                <div className="flex gap-2 mb-2">
                  {product.isFeatured === 1 && (
                    <Badge className="bg-accent text-accent-foreground">
                      Em Destaque
                    </Badge>
                  )}
                  {isPhysical && (
                    <Badge variant="outline" className="gap-1">
                      <Package className="h-3 w-3" />
                      Produto Físico
                    </Badge>
                  )}
                </div>
                
                <h1 className="text-4xl font-bold mb-2">{product.name}</h1>
                
                {product.subCategory && (
                  <p className="text-muted-foreground mb-4">
                    Categoria: {product.subCategory}
                  </p>
                )}
                
                {product.bonus && (
                  <Badge variant="secondary" className="mb-4">
                    <Star className="h-4 w-4 mr-1" />
                    {product.bonus}
                  </Badge>
                )}

                <div className="flex items-baseline gap-4 mb-6">
                  <p className="text-4xl font-bold text-primary">
                    {formatPrice(product.price)}
                  </p>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <p className="text-xl text-muted-foreground line-through">
                      {formatPrice(product.originalPrice)}
                    </p>
                  )}
                </div>

                {/* Shipping Information */}
                {isPhysical && (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                    <Truck className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">
                        {isFreeShipping ? 'Frete Grátis' : `Frete: ${formatPrice(product.shippingCost)}`}
                      </p>
                      <p className="text-sm text-blue-700">
                        Entrega em até 3 dias úteis
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {product.shortDescription && (
                <p className="text-lg text-muted-foreground">
                  {product.shortDescription}
                </p>
              )}

              {product.description && (
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-bold mb-3">Descrição</h3>
                    <p className="text-muted-foreground whitespace-pre-line">
                      {product.description}
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold mb-3">Métodos de Pagamento Aceitos</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      Express
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      PayPay AO
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      Unitel Money
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      Transferência Bancária (IBAN)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" />
                      Pagamento Presencial
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <div className="flex gap-4">
                <Button
                  size="lg"
                  className="flex-1 gap-2"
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

              <p className="text-sm text-muted-foreground text-center">
                {isPhysical 
                  ? 'Produto será enviado após confirmação do pagamento'
                  : 'Entrega instantânea após confirmação do pagamento'
                }
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
