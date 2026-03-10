import Header from "..//components/Header";
import Footer from "..//components/Footer";
import ProductCard from "..//components/ProductCard";
import { Button } from "..//components/ui/button";
import { Card, CardContent } from "..//components/ui/card";
import { Badge } from "..//components/ui/badge";
import { trpc } from "..//lib/trpc";
import { formatPrice } from "..//const";
import { Link } from "wouter";
import { ArrowRight, Zap, Shield, Clock, Headphones, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "..//components/ui/skeleton";
import AnnouncementPopup from "..//components/AnnouncementPopup";
import ProductSearch from "..//components/ProductSearch";
import SalesCounter from "..//components/SalesCounter";
import { useState, useEffect } from "react";

export default function Home() {
  const [currentBanner, setCurrentBanner] = useState(0);
  
  const { data: products, isLoading } = trpc.products.list.useQuery({ isFeatured: 1 });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: banners = [] } = trpc.banners.list.useQuery();
  const { data: popups = [] } = trpc.popups.list.useQuery();

  // Auto-rotate banners
  useEffect(() => {
    if (banners.length > 0) {
      const timer = setInterval(() => {
        setCurrentBanner((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [banners.length]);

  const nextBanner = () => setCurrentBanner((prev) => (prev + 1) % banners.length);
  const prevBanner = () => setCurrentBanner((prev) => (prev - 1 + banners.length) % banners.length);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section - SEMPRE VISÍVEL */}
        <section className="bg-gradient-to-br from-primary via-primary/90 to-primary/80 text-primary-foreground py-20">
          <div className="container">
            <div className="max-w-3xl">
              <Badge className="mb-4 bg-accent text-accent-foreground">
                <Zap className="h-3 w-3 mr-1" />
                Promoção Relâmpago
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold mb-6">
                Recarga de Jogos Rápida e Segura
              </h1>
              <p className="text-xl md:text-2xl mb-8 text-primary-foreground/90">
                Free Fire, Delta Force, Black Clover e muito mais. Entrega instantânea!
              </p>
              <div className="flex flex-wrap gap-4 mb-6">
                <Link href="/produtos">
                  <Button size="lg" variant="secondary" className="gap-2">
                    Fazer Recarga Agora
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/blog">
                  <Button size="lg" variant="outline" className="bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
                    Acessar Blog ou Dicas de Jogo
                  </Button>
                </Link>
              </div>
              
              {/* Sales Counter */}
              <div className="mb-6">
                <SalesCounter className="text-primary-foreground" />
              </div>
              
              {/* Quick Search */}
              <div className="max-w-2xl">
                <ProductSearch placeholder="Busque por Free Fire, Delta Force, Black Clover..." />
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-8 bg-muted/30 border-y border-border">
          <div className="container">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 justify-center">
                <Zap className="h-6 w-6 text-primary" />
                <span className="text-sm font-medium">Entrega Instantânea</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Shield className="h-6 w-6 text-primary" />
                <span className="text-sm font-medium">100% Seguro</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Clock className="h-6 w-6 text-primary" />
                <span className="text-sm font-medium">Suporte 24/7</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Headphones className="h-6 w-6 text-primary" />
                <span className="text-sm font-medium">Atendimento WhatsApp</span>
              </div>
            </div>
          </div>
        </section>

        {/* Promotional Banners Carousel - NOVA SEÇÃO SEPARADA */}
        {banners && banners.length > 0 && (
          <section className="py-12">
            <div className="container">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-foreground mb-2">
                  Promoções Especiais
                </h2>
                <p className="text-muted-foreground">
                  Confira nossas ofertas imperdíveis
                </p>
              </div>
              
              <div className="relative h-[300px] md:h-[400px] rounded-xl overflow-hidden shadow-lg">
                {banners.map((banner, index) => (
                  <div
                    key={banner.id}
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      index === currentBanner ? "opacity-100" : "opacity-0 pointer-events-none"
                    }`}
                  >
                    <div className="absolute inset-0">
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/20" />
                    </div>
                    <div className="relative h-full flex items-center px-8 md:px-16">
                      <div className="max-w-xl text-white">
                        <Badge className="mb-4 bg-accent text-accent-foreground">
                          Oferta Especial
                        </Badge>
                        <h3 className="text-3xl md:text-5xl font-bold mb-4">
                          {banner.title}
                        </h3>
                        {banner.description && (
                          <p className="text-lg md:text-xl mb-6 text-white/90">
                            {banner.description}
                          </p>
                        )}
                        {banner.linkUrl && (
                          <Link href={banner.linkUrl}>
                            <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
                              Ver Oferta
                              <ArrowRight className="h-5 w-5" />
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* Navigation arrows */}
                {banners.length > 1 && (
                  <>
                    <button
                      onClick={prevBanner}
                      className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors z-10"
                      aria-label="Banner anterior"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button
                      onClick={nextBanner}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors z-10"
                      aria-label="Próximo banner"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                    
                    {/* Dots */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                      {banners.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentBanner(index)}
                          className={`w-3 h-3 rounded-full transition-colors ${
                            index === currentBanner ? "bg-white" : "bg-white/50"
                          }`}
                          aria-label={`Ir para banner ${index + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Categories */}
        {categories && categories.length > 0 && (
          <section className="py-12">
            <div className="container">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-foreground mb-2">
                  Explore por Categoria
                </h2>
                <p className="text-muted-foreground">
                  Encontre exatamente o que você procura
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {categories.slice(0, 4).map((category) => (
                  <Link key={category.id} href={`/produtos?categoria=${category.slug}`}>
                    <div className="group relative aspect-square rounded-lg overflow-hidden">
                      <img
                        src={category.imageUrl || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=400&fit=crop"}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 text-white">
                        <h3 className="font-semibold text-lg">{category.name}</h3>
                        <p className="text-sm text-white/80">Ver produtos</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Products */}
        <section className="py-12 bg-muted/30">
          <div className="container">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2">
                  Produtos em Destaque
                </h2>
                <p className="text-muted-foreground">
                  Os mais vendidos e amados pelos nossos clientes
                </p>
              </div>
              <Link href="/produtos">
                <Button variant="outline" className="hidden md:flex border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                  Ver Todos
                </Button>
              </Link>
            </div>
            
            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-square rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {products.slice(0, 8).map((product) => {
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
            ) : (
              <p className="text-center text-muted-foreground py-12">
                Nenhum produto em destaque no momento.
              </p>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-primary text-primary-foreground relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
          </div>
          <div className="container text-center relative">
            <Badge className="mb-4 bg-accent text-accent-foreground text-lg px-4 py-1">
              Pronto para começar?
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Faça sua Recarga Agora
            </h2>
            <p className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
              Escolha seu jogo favorito e receba seus diamantes ou moedas instantaneamente!
            </p>
            <Link href="/produtos">
              <Button size="lg" variant="secondary" className="gap-2">
                Ver Todos os Produtos
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      {/* Announcement Popup */}
      {popups && popups.length > 0 && (
        <AnnouncementPopup popup={popups[0]} />
      )}
    </div>
  );
}
