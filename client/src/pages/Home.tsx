import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { formatPrice, APP_TITLE } from "@/const";
import { Link } from "wouter";
import { ArrowRight, Zap, Shield, Clock, Headphones, ChevronLeft, ChevronRight, Download, ShoppingCart } from "lucide-react";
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
        {/* Hero Section - Gaming Style with Background Image */}
        <section className="relative text-white py-0 md:py-0 overflow-hidden min-h-[500px] md:min-h-[700px] flex items-center bg-slate-900">
          {/* Background Image */}
          <div className="absolute inset-0 z-0">
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: sortedProducts?.[0]?.imageUrl 
                  ? `url('${sortedProducts[0].imageUrl}')`
                  : 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                filter: 'brightness(0.4) saturate(1.2)',
              }}
            />
          </div>
          
          {/* Background Overlay Gradients */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/80 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-red-600/40 via-transparent to-blue-600/20 z-10" />
          
          {/* Hero Content */}
          <div className="container relative z-20">
            <motion.div
              className="max-w-2xl"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight text-white">
                MD<br />RECARGAS
              </h1>
              <p className="text-lg md:text-xl mb-8 text-red-400 font-bold uppercase tracking-wide leading-relaxed max-w-xl">
                Recarga de Jogos com Melhor Preço em Angola<br />
                Entrega Instantânea e 100% Segura<br />
                Suporte 24/7 Disponível<br />
                Compre e Jogue
              </p>
              <div className="flex flex-wrap gap-4 mb-8">
                <Link href="/produtos">
                  <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white font-bold gap-2 rounded-lg">
                    <ShoppingCart className="h-5 w-5" />
                    Comprar Agora
                  </Button>
                </Link>
                <Link href="/blog">
                  <Button size="lg" className="bg-transparent hover:bg-slate-800 text-white font-bold gap-2 rounded-lg border border-red-600">
                    Saiba Mais
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Platform Section */}
        <section className="py-12 md:py-16 bg-slate-950 border-t border-slate-800">
          <div className="container">
            <motion.div
              className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            >
              {[
                { label: "PC", icon: "🖥️", link: "/produtos" },
                { label: "MOBILE", icon: "📱", link: "/produtos" },
                { label: "XBOX", icon: "🎮", link: "/produtos" },
                { label: "PLAYSTATION", icon: "🎮", link: "/produtos" },
              ].map(({ label, icon, link }) => (
                <motion.div
                  key={label}
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } }}
                >
                  <Link href={link}>
                    <div className="flex flex-col items-center justify-center p-6 rounded-lg bg-slate-900 border border-slate-800 hover:border-red-600 transition-all duration-300 cursor-pointer group">
                      <span className="text-4xl mb-3">{icon}</span>
                      <p className="text-sm font-bold text-slate-300 mb-2">{label}</p>
                      <p className="text-red-500 font-bold text-xs hover:text-red-400 transition">VER JOGOS</p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="py-8 bg-slate-900 border-y border-slate-800">
          <div className="container">
            <motion.div
              className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } }}
            >
              {[
                { icon: Zap, label: "Entrega Instantânea", desc: "Receba em minutos" },
                { icon: Shield, label: "100% Seguro", desc: "Pagamento protegido" },
                { icon: Clock, label: "Suporte 24/7", desc: "Sempre disponível" },
                { icon: Headphones, label: "WhatsApp", desc: "Atendimento rápido" },
              ].map(({ icon: Icon, label, desc }) => (
                <motion.div
                  key={label}
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } }}
                  className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 justify-center p-3 rounded-xl bg-slate-800 border border-slate-700 hover:border-red-600 hover:shadow-md transition-all duration-300 group"
                >
                  <div className="p-2 rounded-lg bg-red-600/20 group-hover:bg-red-600/30 transition-colors">
                    <Icon className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="text-center sm:text-left">
                    <p className="text-xs sm:text-sm font-semibold text-slate-200">{label}</p>
                    <p className="text-[10px] text-slate-400 hidden sm:block">{desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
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

        {/* ALL GAMES Separator */}
        <section className="py-8 bg-slate-950 border-t border-slate-800">
          <div className="container">
            <div className="flex items-center justify-center gap-4">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent to-red-600" />
              <h2 className="text-2xl font-black text-red-500 uppercase tracking-wider whitespace-nowrap">
                TODOS OS JOGOS
              </h2>
              <div className="flex-1 h-px bg-gradient-to-l from-transparent to-red-600" />
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="py-12 bg-slate-950">
          <div className="container">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  Recargas em Destaque
                </h2>
                <p className="text-slate-400">
                  As mais vendidas e amadas pelos nossos clientes
                </p>
              </div>
              <Link href="/produtos">
                <Button className="hidden md:flex bg-red-600 hover:bg-red-700 text-white font-bold">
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


        {/* Promotional Banner Section */}
        <section className="py-12 md:py-16 bg-slate-950 border-t border-slate-800">
          <div className="container">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-8 text-center">
              PROMOÇÕES E OFERTAS
            </h2>
            {sortedProducts && sortedProducts.length > 0 && (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.15 } } }}
              >
                {sortedProducts.slice(0, 2).map((product, idx) => (
                  <motion.div
                    key={idx}
                    variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}
                    className="group relative aspect-video rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300"
                  >
                    <Link href={`/produto/${product.slug}`}>
                      <div 
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                          backgroundImage: `url('${product.imageUrl}')`,
                          filter: 'brightness(0.5) saturate(1.3)',
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-transparent" />
                      <div className="absolute inset-0 bg-gradient-to-t from-red-600/30 via-transparent to-blue-600/20" />
                      <div className="absolute inset-0 flex flex-col justify-center p-6 md:p-8 z-10">
                        <h3 className="text-2xl md:text-3xl font-black text-white mb-3 uppercase tracking-wider">
                          {product.name}
                        </h3>
                        <p className="text-sm md:text-base text-slate-200 leading-relaxed max-w-md">
                          {product.shortDescription || 'Recarga rápida e segura'}
                        </p>
                        <div className="mt-4">
                          {product.price && (
                            <span className="inline-block bg-red-600 text-white px-4 py-2 rounded font-bold text-sm">
                              A partir de {formatPrice(product.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-slate-900 to-slate-800 text-white relative overflow-hidden border-t border-slate-700">
          <div className="absolute inset-0 bg-gradient-to-r from-red-600/20 via-transparent to-blue-600/20 z-0" />
          
          <div className="container text-center relative z-10">
            <Badge className="mb-4 bg-red-600 text-white text-lg px-4 py-1">
              Pronto para começar?
            </Badge>
            <h2 className="text-4xl md:text-5xl font-black mb-4 uppercase tracking-wider">
              Faça sua Recarga Agora
            </h2>
            <p className="text-xl text-slate-200 mb-8 max-w-2xl mx-auto">
              Escolha seu jogo favorito e receba seus diamantes ou moedas instantaneamente!
            </p>
            <Link href="/produtos">
              <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white font-bold gap-2">
                Ver Todas as Recargas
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
