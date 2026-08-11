import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { APP_TITLE } from "@/const";
import { Link } from "wouter";
import { ArrowRight, Bolt, ShieldCheck, Headphones, Search, ChevronRight, Sparkles, Gamepad2, Zap, CreditCard } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import AnnouncementPopup from "@/components/AnnouncementPopup";
import BannerCarousel from "@/components/BannerCarousel";
import { useEffect, useMemo } from "react";
import { setSEOTags, addStructuredData, createOrganizationSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";

const CURATION_TABS = ["Recomendadas", "Mais Vendidas", "Em Destaque", "Novidades"];
const ENTER = { hidden: { opacity: 0, y: 26 }, show: { opacity: 1, y: 0 } };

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
        <section className="md-hero-shell relative isolate min-h-[600px] overflow-hidden text-white sm:min-h-[650px] lg:min-h-[720px]">
          <div className="md-hero-image absolute inset-0 bg-cover bg-[65%_center] sm:bg-center" style={{ backgroundImage: "url('/images/md-hero-recharge.jpg')" }} />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.99)_0%,rgba(5,6,8,.91)_40%,rgba(5,6,8,.33)_72%,rgba(5,6,8,.08)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(245,183,33,.18),transparent_27%),radial-gradient(circle_at_18%_75%,rgba(238,60,45,.2),transparent_26%)]" />
          <div className="md-ambient-orb absolute -bottom-28 left-[34%] h-72 w-72 rounded-full bg-[#ee3c2d]/20 blur-3xl" />
          <div className="pointer-events-none absolute right-[4%] top-[12%] hidden select-none font-display text-[14rem] font-black leading-none tracking-[-.1em] text-white/[.035] xl:block">MD</div>
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#f8f6f0] to-transparent" />

          <div className="container relative z-10 flex min-h-[600px] items-center py-20 sm:min-h-[650px] lg:min-h-[720px] lg:py-24">
            <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .1 } } }} className="max-w-[650px]">
              <motion.div variants={ENTER} transition={{ duration: .55, ease: [0.16, 1, .3, 1] }} className="mb-6 inline-flex items-center gap-2 bg-[#f5b721] px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-black shadow-[7px_7px_0_rgba(238,60,45,.9)]">
                <Sparkles className="h-3.5 w-3.5" /> Recargas digitais em Angola
              </motion.div>
              <motion.p variants={ENTER} transition={{ duration: .55 }} className="font-display text-xl font-bold uppercase tracking-[.12em] text-[#f5b721] md:text-2xl">MD Recargas</motion.p>
              <motion.h1 variants={ENTER} transition={{ duration: .7, ease: [0.16, 1, .3, 1] }} className="md-hero-title font-display mt-3 text-5xl font-black uppercase tracking-[-.055em] text-white sm:text-7xl md:text-8xl lg:text-[7.4rem]">
                <span className="block">Carregue.</span><span className="block">Jogue.</span><span className="block text-[#f5b721]">Domine.</span>
              </motion.h1>
              <motion.p variants={ENTER} transition={{ duration: .6 }} className="mt-8 max-w-xl text-sm font-medium leading-7 text-white/78 sm:text-base sm:leading-8">
                Encontre a recarga certa para o seu jogo favorito, com pagamento seguro, atendimento rápido e entrega sem complicação.
              </motion.p>
              <motion.div variants={ENTER} transition={{ duration: .6 }} className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/produtos"><Button className="md-gold-button h-14 w-full rounded-none px-7 text-[11px] font-black uppercase tracking-[0.14em] sm:w-auto">Ver recargas <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
                <Link href="/acompanhar-pedido"><Button variant="outline" className="md-outline-button h-14 w-full rounded-none px-7 text-[11px] font-black uppercase tracking-[0.14em] sm:w-auto">Acompanhar pedido</Button></Link>
              </motion.div>
              {heroProduct && <motion.div variants={ENTER} transition={{ duration: .6 }}><Link href={`/produto/${heroProduct.slug}`} className="mt-11 inline-flex items-center gap-3 border-t border-white/20 pt-4 text-xs font-bold text-white/74 transition-colors hover:text-[#f5b721]"><span className="h-px w-10 bg-[#f5b721]" /> Em destaque: {heroProduct.name} <ChevronRight className="h-4 w-4" /></Link></motion.div>}
            </motion.div>
          </div>
        </section>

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

        {campaignProducts.length > 0 && (
          <section className="md-paper md-card-grid py-14 md:py-20">
            <div className="container">
              <motion.div initial={ENTER.hidden} whileInView={ENTER.show} viewport={{ once: true, margin: "-80px" }} transition={{ duration: .55 }} className="mb-8 flex flex-col gap-4 border-b border-black/15 pb-7 md:flex-row md:items-end md:justify-between">
                <div><p className="md-section-kicker">Destaques que estão a jogar alto</p><h2 className="md-section-title mt-3">Escolha sua<br />próxima recarga</h2></div>
                <Link href="/produtos" className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[.13em] transition-colors hover:text-[#ee3c2d]">Ver todas <ArrowRight className="h-4 w-4" /></Link>
              </motion.div>
              <div className="grid gap-4 md:grid-cols-3">
                {campaignProducts.map((product, index) => <motion.div key={product.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: .55, delay: index * .1 }}><Link href={`/produto/${product.slug}`} className="group relative block min-h-[300px] overflow-hidden bg-[#171717] md:min-h-[360px]"><img src={product.imageUrl || "/placeholder-product.png"} alt={product.name} className="md-image-card absolute inset-0 h-full w-full object-cover opacity-65" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black/[.96] via-black/25 to-black/10" /><div className="relative flex min-h-[300px] max-w-[85%] flex-col justify-end p-6 md:min-h-[360px]"><span className="mb-auto inline-block w-fit bg-[#f5b721] px-2.5 py-1 text-[9px] font-black uppercase tracking-[.14em] text-black">Oferta em destaque</span><h3 className="font-display text-4xl font-black uppercase leading-[.86] tracking-[-.035em] text-white md:text-5xl">{product.name}</h3><span className="mt-5 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.13em] text-[#f5b721]">Comprar agora <ArrowRight className="h-4 w-4" /></span></div></Link></motion.div>)}
              </div>
            </div>
          </section>
        )}

        <section className="md-noise relative overflow-hidden bg-[#171717] py-14 text-white md:py-20">
          <div className="md-banner-grid absolute inset-0 opacity-30" />
          <div className="container grid gap-5 lg:grid-cols-2">
            <motion.article initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6 }} className="group relative min-h-[280px] overflow-hidden border border-white/15 bg-[#0d1017] sm:min-h-[315px]">
              <img src="/images/md-banner-fast-delivery.jpg" alt="Entrega digital rápida para recargas" className="md-image-card absolute inset-0 h-full w-full object-cover opacity-75" loading="lazy" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.94),rgba(5,6,8,.45),transparent)]" />
              <div className="relative flex h-full min-h-[280px] max-w-sm flex-col justify-end p-6 sm:min-h-[315px] sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Velocidade que conta</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.84] tracking-[-.04em]">Entrega sem<br />pausa.</h2><p className="mt-4 text-sm leading-6 text-white/66">Escolha a recarga e avance para uma compra simples, clara e rápida.</p><Link href="/produtos" className="mt-6 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#f5b721]">Explorar recargas <ArrowRight className="h-4 w-4" /></Link></div>
            </motion.article>
            <motion.article initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6, delay: .08 }} className="group relative min-h-[280px] overflow-hidden border border-white/15 bg-[#0d1017] sm:min-h-[315px]">
              <img src="/images/md-banner-secure-payment.jpg" alt="Pagamento seguro na MD Recargas" className="md-image-card absolute inset-0 h-full w-full object-cover opacity-75" loading="lazy" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.94),rgba(5,6,8,.48),transparent)]" />
              <div className="relative flex h-full min-h-[280px] max-w-sm flex-col justify-end p-6 sm:min-h-[315px] sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Compra protegida</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.84] tracking-[-.04em]">Pague com<br />confiança.</h2><p className="mt-4 text-sm leading-6 text-white/66">Cada etapa foi pensada para você comprar com tranquilidade.</p><Link href="/acompanhar-pedido" className="mt-6 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#f5b721]">Acompanhar pedido <ArrowRight className="h-4 w-4" /></Link></div>
            </motion.article>
          </div>
        </section>

        <section className="md-paper py-16 md:py-24">
          <div className="container">
            <div className="flex flex-col gap-5 border-b border-black/15 pb-8 md:flex-row md:items-end md:justify-between"><div><p className="md-section-kicker">Recargas para todos os estilos</p><h2 className="md-section-title mt-3">Os jogos<br />que movem você</h2></div><Link href="/produtos" className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[.13em] text-[#171717] transition-colors hover:text-[#ee3c2d]">Ver catálogo completo <ArrowRight className="h-4 w-4" /></Link></div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-b border-black/10 pb-5">{CURATION_TABS.map((label, index) => <span key={label} className={["cursor-default text-[11px] font-black uppercase tracking-[.12em]", index === 0 ? "border-b-2 border-[#ee3c2d] pb-2 text-[#171717]" : "text-black/40"].join(" ")}>{label}</span>)}<Link href="/produtos" className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-black/55 hover:text-black"><Search className="h-3.5 w-3.5" /> Procurar</Link></div>
            {isLoading ? <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <Skeleton key={item} className="aspect-[4/5] rounded-none bg-black/10" />)}</div> : sortedProducts.length > 0 ? <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{sortedProducts.slice(0, 8).map((product, index) => { const category = categories?.find((item) => item.id === product.categoryId); return <motion.div key={product.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: .45, delay: (index % 4) * .06 }}><ProductCard id={product.id} name={product.name} slug={product.slug} price={product.price} originalPrice={product.originalPrice} imageUrl={product.imageUrl} bonus={product.bonus} shortDescription={product.shortDescription} categoryName={category?.name} isFeatured={product.isFeatured} salesCount={product.salesCount} /></motion.div>; })}</div> : <p className="py-16 text-center text-sm text-black/55">Nenhuma recarga em destaque no momento.</p>}
            <div className="mt-12 text-center"><Link href="/produtos"><Button className="h-14 rounded-none border border-[#171717] bg-transparent px-8 text-[10px] font-black uppercase tracking-[.14em] text-[#171717] hover:bg-[#171717] hover:text-white">Explorar todas as recargas <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div>
          </div>
        </section>

        {visibleCategories.length > 0 && <section className="relative overflow-hidden bg-[#111216] py-16 text-white md:py-24"><div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_15%,rgba(238,60,45,.24),transparent_26%),radial-gradient(circle_at_8%_90%,rgba(245,183,33,.18),transparent_25%)]" /><div className="container relative"><div className="flex flex-col gap-5 border-b border-white/15 pb-8 md:flex-row md:items-end md:justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Escolha sua plataforma</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.86] tracking-[-.045em] text-white md:text-7xl">Explore por<br />categoria</h2></div><p className="max-w-xs text-sm leading-7 text-white/60">Todo o catálogo atual permanece disponível, organizado para você chegar mais rápido no que precisa.</p></div><div className="mt-9 grid gap-4 md:grid-cols-3">{visibleCategories.map((category, index) => <motion.div key={category.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .55, delay: index * .09 }}><Link href={`/produtos?categoria=${category.slug}`} className="group relative block min-h-[310px] overflow-hidden border border-white/15 md:min-h-[430px]"><img src={category.imageUrl || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&h=1100&fit=crop"} alt={category.name} className="md-image-card absolute inset-0 h-full w-full object-cover opacity-65" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent" /><div className="absolute left-5 top-5 flex h-9 w-9 items-center justify-center border border-white/35 text-[10px] font-black text-[#f5b721]">0{index + 1}</div><div className="absolute inset-x-6 bottom-7"><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Ver produtos</p><h3 className="font-display mt-2 text-4xl font-black uppercase leading-[.9] tracking-[-.035em] text-white">{category.name}</h3></div></Link></motion.div>)}</div></div></section>}

        {banners.length > 0 && <section className="md-paper border-y border-black/10 py-12 md:py-16"><div className="container"><div className="mb-7"><p className="md-section-kicker">Ofertas que estão a correr</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.9] tracking-[-.04em] md:text-5xl">Promoções e novidades</h2></div><BannerCarousel banners={banners} /></div></section>}

        <section className="relative isolate overflow-hidden bg-[#08090b] py-16 text-white md:py-24"><img src="/images/md-cta-games.jpg" alt="Controle de videojogo e recargas digitais" className="absolute inset-0 h-full w-full object-cover object-center opacity-80" loading="lazy" /><div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.98),rgba(5,6,8,.84)_48%,rgba(5,6,8,.16))]" /><div className="container relative grid gap-9 lg:grid-cols-[1fr_auto] lg:items-end"><div><p className="text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]">Pronto para a próxima partida?</p><h2 className="font-display mt-4 max-w-3xl text-6xl font-black uppercase leading-[.84] tracking-[-.055em] md:text-8xl">Sua recarga<br /><span className="text-[#f5b721]">começa aqui.</span></h2><p className="mt-7 max-w-xl text-sm leading-7 text-white/78">Escolha o produto, selecione a opção certa e siga para um pagamento simples, protegido e feito para você voltar ao jogo.</p><div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/produtos"><Button className="md-gold-button h-14 w-full rounded-none px-7 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Comprar agora <ArrowRight className="ml-2 h-4 w-4" /></Button></Link><Link href="/suporte"><Button variant="outline" className="md-outline-button h-14 w-full rounded-none px-7 text-[10px] font-black uppercase tracking-[.14em] sm:w-auto">Precisa de ajuda?</Button></Link></div></div><div className="hidden max-w-[185px] border-l border-white/25 pl-5 text-xs leading-6 text-white/62 lg:block"><span className="block font-display text-4xl font-black text-[#f5b721]">01</span>Escolha. Pague. Receba. Jogue.</div></div></section>
      </main>

      <Footer />
      {popups.length > 0 && <AnnouncementPopup popup={popups[0]} />}
    </div>
  );
}
