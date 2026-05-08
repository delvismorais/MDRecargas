import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Link } from "wouter";
import { ArrowRight, Zap, Shield, Clock, Headphones, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import AnnouncementPopup from "@/components/AnnouncementPopup";
import BannerCarousel from "@/components/BannerCarousel";

import SalesCounter from "@/components/SalesCounter";
import { useState, useEffect, useMemo } from "react";
import { setSEOTags, addStructuredData, createOrganizationSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";

export default function Home() {
  const { data: products, isLoading } = trpc.products.list.useQuery({ isFeatured: 1 });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: ctaBannerImage } = trpc.settings.getCtaBannerImage.useQuery();

  const sortedProducts = useMemo(() => {
    if (!products) return [];
    return [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
  }, [products]);
  const { data: banners = [] } = trpc.banners.list.useQuery();
  const { data: popups = [] } = trpc.popups.list.useQuery();

  useEffect(() => {
    setSEOTags({
      title: `${APP_TITLE} | Recarga de Jogos em Angola`,
      description: 'Recarga de diamantes para Free Fire, Delta Force, Black Clover e muito mais. Entrega instantânea, segura e com melhor preço em Angola.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: DEFAULT_SEO_CONFIG.keywords,
    });

    addStructuredData(createOrganizationSchema());
  }, []);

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

        {/* Promotional Banners Carousel */}
        {banners && banners.length > 0 && (
          <section className="py-4 md:py-8 bg-muted/10">
            <div className="container px-0 md:px-4">
              <BannerCarousel banners={banners} />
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
              <motion.div 
                className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                variants={{
                  hidden: { opacity: 0 },
                  show: {
                    opacity: 1,
                    transition: { staggerChildren: 0.1 }
                  }
                }}
              >
                {categories.slice(0, 4).map((category) => (
                  <motion.div
                    key={category.id}
                    variants={{
                      hidden: { opacity: 0, scale: 0.9 },
                      show: { opacity: 1, scale: 1, transition: { duration: 0.4 } }
                    }}
                  >
                    <Link href={`/produtos?categoria=${category.slug}`}>
                      <div className="group relative aspect-square rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-500">
                        <img
                          src={category.imageUrl || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=400&fit=crop"}
                          alt={category.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent group-hover:from-black/90 transition-colors" />
                        <div className="absolute bottom-4 left-4 right-4 text-white transform group-hover:translate-y-[-4px] transition-transform">
                          <h3 className="font-bold text-lg md:text-xl mb-1">{category.name}</h3>
                          <div className="flex items-center text-xs text-white/80 font-medium">
                            <span className="bg-primary/80 px-2 py-0.5 rounded-full mr-2">Explorar</span>
                            <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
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
            ) : sortedProducts && sortedProducts.length > 0 ? (
              <motion.div 
                className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-100px" }}
                variants={{
                  hidden: { opacity: 0 },
                  show: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.1
                    }
                  }
                }}
              >
                {sortedProducts.slice(0, 8).map((product) => {
                  const category = categories?.find(c => c.id === product.categoryId);
                  return (
                    <motion.div
                      key={product.id}
                      variants={{
                        hidden: { opacity: 0, y: 20 },
                        show: { opacity: 1, y: 0, transition: { duration: 0.5 } }
                      }}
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
              </motion.div>
            ) : (
              <p className="text-center text-muted-foreground py-12">
                Nenhum produto em destaque no momento.
              </p>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-primary text-primary-foreground relative overflow-hidden">
          {/* Background Image with Blur */}
          {ctaBannerImage?.imageUrl && (
            <div className="absolute inset-0 opacity-20">
              <img
                src={ctaBannerImage.imageUrl}
                alt="Banner Background"
                className="w-full h-full object-cover blur-md"
              />
            </div>
          )}
          
          {/* Fallback Pattern */}
          {!ctaBannerImage?.imageUrl && (
            <div className="absolute inset-0 opacity-10">
              <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
            </div>
          )}
          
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
