import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { APP_TITLE } from "@/const";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck, Headphones, Gamepad2, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import AnnouncementPopup from "@/components/AnnouncementPopup";
import BannerCarousel from "@/components/BannerCarousel";
import HomeHero from "@/components/HomeHero";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";
import ProductCard from "@/components/ProductCard";
import { useEffect, useMemo } from "react";
import { setSEOTags, addStructuredData, createOrganizationSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";
import { HOME_VISUAL_ASSETS } from "@/lib/homeVisualAssets";

const MAX_HOME_FEATURED_PRODUCTS = 10;
const MAX_HOME_CATEGORIES = 4;
const ENTER = { hidden: { opacity: 0, y: 26 }, show: { opacity: 1, y: 0 } };
const HOME_GAME_ART = [
  { name: "Free Fire", image: "/games/free-fire.jpg", hint: "Diamantes e passes" },
  { name: "Black Clover", image: "/games/black-clover.jpg", hint: "Recargas digitais" },
  { name: "Delta Force", image: "/games/delta-force.png", hint: "Prepare a operação" },
  { name: "PlayStation e Xbox", image: "/uploads/psn.png", hint: "Gift cards e jogos" },
];

export default function Home() {
  const { data: products, isLoading } = trpc.products.list.useQuery({});
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: banners = [] } = trpc.banners.list.useQuery();
  const { data: popups = [] } = trpc.popups.list.useQuery();

  const sortedProducts = useMemo(() => {
    if (!products) return [];
    return [...products].sort((left, right) => {
      const featuredDifference = (right.isFeatured || 0) - (left.isFeatured || 0);
      if (featuredDifference !== 0) return featuredDifference;

      const salesDifference = (right.salesCount || 0) - (left.salesCount || 0);
      if (salesDifference !== 0) return salesDifference;

      return right.id - left.id;
    });
  }, [products]);

  const homeProducts = sortedProducts.slice(0, MAX_HOME_FEATURED_PRODUCTS);
  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    (products || []).forEach((product) => {
      counts.set(product.categoryId, (counts.get(product.categoryId) || 0) + 1);
    });
    return counts;
  }, [products]);
  const homeCategories = useMemo(() => {
    if (!categories?.length) return [];
    return [...categories]
      .sort((left, right) => {
        const homePriority = (right.showOnHome || 0) - (left.showOnHome || 0);
        if (homePriority !== 0) return homePriority;

        const productCountDifference = (categoryCounts.get(right.id) || 0) - (categoryCounts.get(left.id) || 0);
        if (productCountDifference !== 0) return productCountDifference;

        return left.id - right.id;
      })
      .slice(0, MAX_HOME_CATEGORIES);
  }, [categories, categoryCounts]);
  const hasMoreCategories = (categories?.length || 0) > homeCategories.length;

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
    <div className="md-home-page min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />

      <main>
          <HomeHero heroProducts={sortedProducts} />
          <div className="container flex justify-center py-8 sm:py-10"><RecarguinhaHint compact pose="welcome" message={RECARGUINHA_PHRASES.home} /></div>

        <section className="md-stats-strip overflow-hidden text-white">
          <div className="container grid divide-y divide-white/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { icon: Zap, title: "Entrega rápida", text: "Recargas sem demora" },
              { icon: ShieldCheck, title: "Pagamento seguro", text: "Compra protegida" },
              { icon: Headphones, title: "Suporte humano", text: "Ajuda quando precisar" },
              { icon: Gamepad2, title: "Muitos jogos", text: "Encontre sua recarga" },
            ].map(({ icon: Icon, title, text }, index) => (
              <motion.div key={title} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .07 }} className="flex min-h-20 items-center gap-3 px-4 py-4 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#f5b721]/45 bg-black/20 text-[#f5b721]"><Icon className="h-4 w-4" /></span>
                <span><span className="block text-[11px] font-black uppercase tracking-[.09em]">{title}</span><span className="mt-0.5 block text-xs text-white/52">{text}</span></span>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="md-paper border-b border-black/10 py-10 md:py-14" aria-label="Jogos em destaque"><div className="container"><div className="mb-5 flex items-end justify-between gap-4"><div><p className="md-section-kicker">Universo gamer MD</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.9] tracking-[-.04em] md:text-5xl">Escolha o seu jogo</h2></div><Link href="/produtos" className="hidden text-[10px] font-black uppercase tracking-[.14em] text-[#ee3c2d] sm:block">Ver catálogo completo <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link></div><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{HOME_GAME_ART.map((game) => <Link key={game.name} href="/produtos" className="group relative min-h-[170px] overflow-hidden border border-black/10 bg-[#171717] sm:min-h-[220px]"><img src={game.image} alt={game.name} className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-95" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" /><div className="absolute inset-x-4 bottom-4"><p className="text-[9px] font-black uppercase tracking-[.13em] text-[#f5b721]">{game.hint}</p><h3 className="font-display mt-1 text-2xl font-black uppercase leading-none text-white">{game.name}</h3></div></Link>)}</div></div></section>

        {homeProducts.length > 0 && (
          <section className="md-paper md-card-grid py-14 md:py-20" aria-labelledby="home-products-title">
            <div className="container">
              <motion.div initial={ENTER.hidden} whileInView={ENTER.show} viewport={{ once: true, margin: "-80px" }} transition={{ duration: .55 }} className="mb-8 flex flex-col gap-5 border-b border-black/15 pb-7 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="md-section-kicker">Destaques que estão a jogar alto</p>
                  <h2 id="home-products-title" className="md-section-title mt-3">Escolha sua<br />próxima recarga</h2>
                  <p className="mt-3 max-w-md text-sm leading-6 text-black/55">Até 10 recargas em destaque com preço, detalhes e ação de compra visíveis para você decidir mais rápido.</p>
                </div>
                <Link href="/produtos" aria-label="Ver todos os produtos" className="shrink-0">
                  <Button className="md-gold-button md-hero-cta-primary md-home-cta h-13 w-full rounded-none px-6 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Ver todos os produtos <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </Link>
              </motion.div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {homeProducts.map((product, index) => (
                  <motion.div key={product.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: .5, delay: Math.min(index, 5) * .06 }} className="min-w-0">
                    <ProductCard
                      id={product.id}
                      name={product.name}
                      slug={product.slug}
                      price={product.price}
                      originalPrice={product.originalPrice}
                      imageUrl={product.imageUrl}
                      bonus={product.bonus}
                      shortDescription={product.shortDescription}
                      categoryName={categories?.find((category) => category.id === product.categoryId)?.name}
                      isFeatured={product.isFeatured}
                      salesCount={product.salesCount}
                    />
                  </motion.div>
                ))}
              </div>
              <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-black/15 pt-7 sm:flex-row">
                <p className="text-xs font-semibold text-black/50">Quer explorar o catálogo completo? Há mais recargas esperando por você.</p>
                <Link href="/produtos" aria-label="Explorar todos os produtos" className="shrink-0">
                  <Button variant="outline" className="md-home-cta h-12 w-full rounded-none border-[#171717] px-6 text-[10px] font-black uppercase tracking-[.14em] text-[#171717] transition-colors hover:bg-[#171717] hover:text-[#f5b721] sm:w-auto">Explorar catálogo completo <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className="md-noise relative overflow-hidden bg-[#171717] py-14 text-white md:py-20">
          <div className="md-banner-grid absolute inset-0 opacity-30" />
          <div className="container grid gap-5 lg:grid-cols-2">
            <motion.article initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6 }} className="group relative min-h-[280px] overflow-hidden border border-white/15 bg-[#0d1017] sm:min-h-[315px]">
              <img src={HOME_VISUAL_ASSETS.battle} alt="Entrega digital rápida para recargas" className="md-image-card absolute inset-0 h-full w-full object-cover opacity-75" loading="lazy" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.94),rgba(5,6,8,.45),transparent)]" />
              <div className="relative flex h-full min-h-[280px] max-w-sm flex-col justify-end p-6 sm:min-h-[315px] sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Velocidade que conta</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.84] tracking-[-.04em]">Entrega sem<br />pausa.</h2><p className="mt-4 text-sm leading-6 text-white/66">Escolha a recarga e avance para uma compra simples, clara e rápida.</p><Link href="/produtos" className="mt-6 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#f5b721]">Explorar recargas <ArrowRight className="h-4 w-4" /></Link></div>
            </motion.article>
            <motion.article initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6, delay: .08 }} className="group relative min-h-[280px] overflow-hidden border border-white/15 bg-[#0d1017] sm:min-h-[315px]">
              <img src={HOME_VISUAL_ASSETS.console} alt="Pagamento seguro na MD Recargas" className="md-image-card absolute inset-0 h-full w-full object-cover opacity-75" loading="lazy" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.94),rgba(5,6,8,.48),transparent)]" />
              <div className="relative flex h-full min-h-[280px] max-w-sm flex-col justify-end p-6 sm:min-h-[315px] sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Compra protegida</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.84] tracking-[-.04em]">Pague com<br />confiança.</h2><p className="mt-4 text-sm leading-6 text-white/66">Cada etapa foi pensada para você comprar com tranquilidade.</p><Link href="/acompanhar-pedido" className="mt-6 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#f5b721]">Acompanhar pedido <ArrowRight className="h-4 w-4" /></Link></div>
            </motion.article>
          </div>
        </section>


        {homeCategories.length > 0 && <section className="relative overflow-hidden bg-[#111216] py-16 text-white md:py-24" aria-labelledby="home-categories-title"><div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_15%,rgba(238,60,45,.24),transparent_26%),radial-gradient(circle_at_8%_90%,rgba(245,183,33,.18),transparent_25%)]" /><div className="container relative"><div className="flex flex-col gap-5 border-b border-white/15 pb-8 md:flex-row md:items-end md:justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Escolha sua plataforma</p><h2 id="home-categories-title" className="font-display mt-3 text-5xl font-black uppercase leading-[.86] tracking-[-.045em] text-white md:text-7xl">Explore por<br />categoria</h2></div><div className="flex flex-col items-start gap-4 sm:items-end"><p className="max-w-xs text-sm leading-7 text-white/60">As quatro categorias principais ficam aqui. O catálogo completo continua disponível na página de produtos.</p>{hasMoreCategories && <Link href="/produtos" aria-label="Ver todas as categorias" className="shrink-0"><Button className="md-gold-button md-hero-cta-primary md-home-cta h-13 w-full rounded-none px-6 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Ver todas as categorias <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>}</div></div><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{homeCategories.map((category, index) => <motion.div key={category.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .55, delay: index * .09 }}><Link href={`/produtos?categoria=${category.slug}`} className="group relative block min-h-[310px] overflow-hidden border border-white/15 md:min-h-[430px]"><img src={category.imageUrl || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&h=1100&fit=crop"} alt={category.name} className="md-image-card absolute inset-0 h-full w-full object-cover opacity-65" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent" /><div className="absolute left-5 top-5 flex h-9 w-9 items-center justify-center border border-white/35 text-[10px] font-black text-[#f5b721]">0{index + 1}</div><div className="absolute inset-x-6 bottom-7"><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">{categoryCounts.get(category.id) || 0} recargas disponíveis</p><h3 className="font-display mt-2 text-4xl font-black uppercase leading-[.9] tracking-[-.035em] text-white">{category.name}</h3></div></Link></motion.div>)}</div></div></section>}

        {banners.length > 0 && <section className="md-paper border-y border-black/10 py-12 md:py-16"><div className="container"><div className="mb-7"><p className="md-section-kicker">Ofertas que estão a correr</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.9] tracking-[-.04em] md:text-5xl">Promoções e novidades</h2></div><BannerCarousel banners={banners} /></div></section>}

        <section className="relative isolate overflow-hidden bg-[#08090b] py-16 text-white md:py-24"><img src={HOME_VISUAL_ASSETS.fantasy} alt="Controle de videojogo e recargas digitais" className="absolute inset-0 h-full w-full object-cover object-center opacity-80" loading="lazy" /><div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.98),rgba(5,6,8,.84)_48%,rgba(5,6,8,.16))]" /><div className="container relative grid gap-9 lg:grid-cols-[1fr_auto] lg:items-end"><div><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Pronto para a próxima partida?</p><h2 className="font-display mt-4 max-w-3xl text-6xl font-black uppercase leading-[.84] tracking-[-.055em] md:text-8xl">Sua recarga<br /><span className="text-[#f5b721]">começa aqui.</span></h2><p className="mt-7 max-w-xl text-sm leading-7 text-white/78">Escolha o produto, selecione a opção certa e siga para um pagamento simples, protegido e feito para você voltar ao jogo.</p><div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/produtos"><Button className="md-gold-button md-home-cta md-buy-now-cta h-14 w-full rounded-none px-7 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Comprar agora <ArrowRight className="ml-2 h-4 w-4" /></Button></Link><Link href="/suporte"><Button variant="outline" className="md-outline-button md-home-cta h-14 w-full rounded-none px-7 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Precisa de ajuda?</Button></Link></div></div><div className="hidden max-w-[185px] border-l border-white/25 pl-5 text-xs leading-6 text-white/62 lg:block"><span className="block font-display text-4xl font-black text-[#f5b721]">01</span>Escolha. Pague. Receba. Jogue.</div></div></section>
      </main>

      <Footer />
      {popups.length > 0 && <AnnouncementPopup popup={popups[0]} />}
    </div>
  );
}
