import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { APP_TITLE, formatPrice } from "@/const";
import { Link } from "wouter";
import { ArrowRight, Bolt, ShieldCheck, Headphones, Search, ChevronRight, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import AnnouncementPopup from "@/components/AnnouncementPopup";
import BannerCarousel from "@/components/BannerCarousel";
import { useEffect, useMemo } from "react";
import { setSEOTags, addStructuredData, createOrganizationSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";

const CURATION_TABS = ["Recomendadas", "Mais Vendidas", "Em Destaque", "Novidades"];

export default function Home() {
  const { data: products, isLoading } = trpc.products.list.useQuery({ isFeatured: 1 });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: banners = [] } = trpc.banners.list.useQuery();
  const { data: popups = [] } = trpc.popups.list.useQuery();

  const sortedProducts = useMemo(() => {
    if (!products) return [];
    return [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
  }, [products]);

  const heroProduct = sortedProducts[0];
  const campaignProducts = sortedProducts.slice(0, 3);
  const visibleCategories = categories?.slice(0, 3) || [];

  useEffect(() => {
    setSEOTags({
      title: `${APP_TITLE} | Recarga de Jogos em Angola`,
      description: "Recargas de jogos rápidas e seguras em Angola. Escolha seu jogo, pague com confiança e receba sem demora.",
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: "website",
      keywords: DEFAULT_SEO_CONFIG.keywords,
    });
    addStructuredData(createOrganizationSchema());
  }, []);

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />

      <main>
        <section className="relative isolate min-h-[570px] overflow-hidden bg-[#181818] text-white md:min-h-[680px]">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-700"
            style={{
              backgroundImage: heroProduct?.imageUrl
                ? `url('${heroProduct.imageUrl}')`
                : "linear-gradient(125deg, #31260a 0%, #121212 45%, #3d1511 100%)",
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_28%,rgba(245,183,33,.32),transparent_28%),linear-gradient(90deg,rgba(10,10,10,.98)_3%,rgba(10,10,10,.83)_42%,rgba(10,10,10,.18)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#f8f6f0] to-transparent" />
          <div className="pointer-events-none absolute right-[8%] top-24 hidden select-none font-display text-[13rem] font-black leading-none tracking-[-.08em] text-white/[.04] xl:block">MD</div>

          <div className="container relative z-10 flex min-h-[570px] items-center py-16 md:min-h-[680px] md:py-20">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl"
            >
              <div className="mb-5 inline-flex items-center gap-2 bg-[#f5b721] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-black shadow-[6px_6px_0_rgba(238,60,45,.9)]">
                <Sparkles className="h-3.5 w-3.5" /> Recargas digitais em Angola
              </div>
              <p className="font-display text-xl font-bold uppercase tracking-[0.12em] text-[#f5b721] md:text-2xl">MD Recargas</p>
              <h1 className="font-display mt-2 max-w-xl text-6xl font-black uppercase leading-[.78] tracking-[-.055em] text-white sm:text-7xl md:text-8xl">
                Carregue.<br />Jogue.<br /><span className="text-[#f5b721]">Domine.</span>
              </h1>
              <p className="mt-7 max-w-lg text-sm font-medium leading-7 text-white/72 md:text-base">
                Encontre a recarga certa para o seu jogo favorito, com pagamento seguro, atendimento rápido e entrega sem complicação.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/produtos">
                  <Button className="md-gold-button h-13 rounded-none px-6 text-[11px] font-black uppercase tracking-[0.14em]">
                    Ver recargas <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/acompanhar-pedido">
                  <Button variant="outline" className="md-outline-button h-13 rounded-none px-6 text-[11px] font-black uppercase tracking-[0.14em]">
                    Acompanhar pedido
                  </Button>
                </Link>
              </div>
              {heroProduct && (
                <Link href={`/produto/${heroProduct.slug}`} className="mt-10 inline-flex items-center gap-3 text-xs font-bold text-white/70 transition-colors hover:text-[#f5b721]">
                  <span className="h-px w-10 bg-[#f5b721]" />
                  Em destaque: {heroProduct.name} <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </motion.div>
          </div>
        </section>

        <section className="border-y border-black/10 bg-[#f0ede4]">
          <div className="container grid divide-y divide-black/10 py-2 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { icon: Bolt, title: "Entrega rápida", text: "Recargas sem demora" },
              { icon: ShieldCheck, title: "Pagamento seguro", text: "Compra protegida" },
              { icon: Headphones, title: "Suporte humano", text: "Ajuda quando precisar" },
              { icon: Search, title: "Muitos jogos", text: "Encontre sua recarga" },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-center gap-3 px-3 py-4 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#171717] text-[#f5b721]"><Icon className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[11px] font-black uppercase tracking-[0.08em] text-[#171717]">{title}</span>
                  <span className="mt-0.5 block text-xs text-black/55">{text}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {campaignProducts.length > 0 && (
          <section className="md-paper md-card-grid py-10 md:py-16">
            <div className="container grid gap-4 md:grid-cols-3">
              {campaignProducts.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                >
                  <Link href={`/produto/${product.slug}`} className="group relative block min-h-64 overflow-hidden bg-[#171717] md:min-h-72">
                    <img src={product.imageUrl || "/placeholder-product.png"} alt={product.name} className="absolute inset-0 h-full w-full object-cover opacity-65 transition-transform duration-700 group-hover:scale-110" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
                    <div className="relative flex min-h-64 max-w-[72%] flex-col justify-end p-6 md:min-h-72">
                      <span className="mb-auto inline-block w-fit bg-[#f5b721] px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-black">Oferta em destaque</span>
                      <h2 className="font-display text-3xl font-black uppercase leading-[.84] tracking-[-.035em] text-white md:text-4xl">{product.name}</h2>
                      <span className="mt-4 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.13em] text-[#f5b721]">Comprar agora <ArrowRight className="h-4 w-4" /></span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <section className="md-paper py-14 md:py-20">
          <div className="container">
            <div className="flex flex-col gap-5 border-b border-black/15 pb-7 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="md-section-kicker">Recargas para todos os estilos</p>
                <h2 className="md-section-title mt-3">Os jogos<br />que movem você</h2>
              </div>
              <Link href="/produtos" className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.13em] text-[#171717] transition-colors hover:text-[#ee3c2d]">
                Ver catálogo completo <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-b border-black/10 pb-5">
              {CURATION_TABS.map((label, index) => (
                <span key={label} className={[
                  "cursor-default text-[11px] font-black uppercase tracking-[0.12em]",
                  index === 0 ? "border-b-2 border-[#ee3c2d] pb-2 text-[#171717]" : "text-black/40",
                ].join(" ")}>{label}</span>
              ))}
              <Link href="/produtos" className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-black/55 hover:text-black">
                <Search className="h-3.5 w-3.5" /> Procurar
              </Link>
            </div>

            {isLoading ? (
              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <Skeleton key={item} className="aspect-[4/5] rounded-none bg-black/10" />)}
              </div>
            ) : sortedProducts.length > 0 ? (
              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
                {sortedProducts.slice(0, 8).map((product) => {
                  const category = categories?.find((item) => item.id === product.categoryId);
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
                      salesCount={product.salesCount}
                    />
                  );
                })}
              </div>
            ) : (
              <p className="py-16 text-center text-sm text-black/55">Nenhuma recarga em destaque no momento.</p>
            )}

            <div className="mt-10 text-center">
              <Link href="/produtos">
                <Button className="border border-[#171717] bg-transparent px-7 py-5 text-[10px] font-black uppercase tracking-[0.14em] text-[#171717] hover:bg-[#171717] hover:text-white">
                  Explorar todas as recargas <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {visibleCategories.length > 0 && (
          <section className="bg-[#171717] py-14 text-white md:py-20">
            <div className="container">
              <div className="flex flex-col gap-4 border-b border-white/15 pb-7 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#f5b721]">Escolha sua plataforma</p>
                  <h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.82] tracking-[-.045em] text-white md:text-7xl">Explore por<br />categoria</h2>
                </div>
                <p className="max-w-xs text-sm leading-6 text-white/55">Todo o catálogo atual permanece disponível, organizado para você chegar mais rápido no que precisa.</p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {visibleCategories.map((category, index) => (
                  <Link key={category.id} href={`/produtos?categoria=${category.slug}`} className="group relative min-h-72 overflow-hidden border border-white/10 md:min-h-96">
                    <img src={category.imageUrl || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&h=1100&fit=crop"} alt={category.name} className="absolute inset-0 h-full w-full object-cover opacity-65 transition-transform duration-700 group-hover:scale-110" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent" />
                    <div className="absolute left-5 top-5 flex h-8 w-8 items-center justify-center border border-white/35 text-[10px] font-black text-[#f5b721]">0{index + 1}</div>
                    <div className="absolute inset-x-5 bottom-6">
                      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#f5b721]">Ver produtos</p>
                      <h3 className="font-display mt-2 text-4xl font-black uppercase leading-none tracking-[-.035em] text-white">{category.name}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {banners.length > 0 && (
          <section className="md-paper border-y border-black/10 py-10 md:py-14">
            <div className="container">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <p className="md-section-kicker">Ofertas que estão a correr</p>
                  <h2 className="font-display mt-2 text-4xl font-black uppercase leading-none tracking-[-.04em] md:text-5xl">Promoções e novidades</h2>
                </div>
              </div>
              <BannerCarousel banners={banners} />
            </div>
          </section>
        )}

        <section className="relative overflow-hidden bg-[#ee3c2d] py-16 text-white md:py-20">
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[linear-gradient(135deg,transparent_0%,rgba(0,0,0,.14)_100%)] lg:block" />
          <div className="container relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.17em] text-white/75">Pronto para a próxima partida?</p>
              <h2 className="font-display mt-3 max-w-3xl text-6xl font-black uppercase leading-[.78] tracking-[-.055em] md:text-8xl">Sua recarga<br /><span className="text-[#f5b721]">começa aqui.</span></h2>
              <p className="mt-7 max-w-xl text-sm leading-7 text-white/80">Escolha o produto, selecione a opção certa e siga para um pagamento simples e protegido.</p>
            </div>
            <Link href="/produtos">
              <Button className="h-14 rounded-none bg-[#171717] px-7 text-[11px] font-black uppercase tracking-[0.14em] text-white hover:bg-white hover:text-black">
                Comprar agora <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
      {popups.length > 0 && <AnnouncementPopup popup={popups[0]} />}
    </div>
  );
}
