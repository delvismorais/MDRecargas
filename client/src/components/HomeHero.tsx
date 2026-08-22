import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { HOME_VISUAL_ASSETS } from "@/lib/homeVisualAssets";
import { RECARGUINHA_POSES } from "@/lib/mascot";

type HeroProduct = { name: string; slug: string };


const HERO_SLIDES = [
  {
    image: HOME_VISUAL_ASSETS.hero,
    eyebrow: "MD Recargas",
    title: ["Carregue.", "Jogue.", "Domine."],
    description: "Encontre a recarga certa para o seu jogo favorito, com pagamento seguro, atendimento rápido e entrega sem complicação.",
    accent: "Domine.",
  },
  {
    image: HOME_VISUAL_ASSETS.console,
    eyebrow: "Escolha. Pague. Receba.",
    title: ["A próxima", "partida começa", "agora."],
    description: "Recargas digitais pensadas para você voltar ao jogo sem perder tempo entre uma compra e outra.",
    accent: "agora.",
  },
  {
    image: HOME_VISUAL_ASSETS.battle,
    eyebrow: "Entrega digital rápida",
    title: ["O seu jogo", "não precisa", "esperar."],
    description: "Crie o pedido, faça o pagamento pelo método que preferir e acompanhe cada atualização em tempo real.",
    accent: "esperar.",
  },
  {
    image: HOME_VISUAL_ASSETS.voxel,
    eyebrow: "Suporte que acompanha",
    title: ["Recarga clara.", "Compra segura.", "Jogo sem pausa."],
    description: "Dados de pagamento organizados, comprovativo simples e uma equipa pronta para ajudar quando precisar.",
    accent: "Jogo sem pausa.",
  },
  {
    image: HOME_VISUAL_ASSETS.fantasy,
    eyebrow: "Pagamento com confiança",
    title: ["Você escolhe", "a recarga.", "Nós cuidamos."],
    description: "Use Express, PayPay AO, Unitel Money ou transferência bancária e mantenha o pedido sempre ao seu alcance.",
    accent: "Nós cuidamos.",
  },
] as const;

export default function HomeHero({ heroProducts }: { heroProducts: HeroProduct[] }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const active = HERO_SLIDES[activeSlide];
  const activeHeroProduct = heroProducts.length > 0 ? heroProducts[activeProductIndex % heroProducts.length] : undefined;

  useEffect(() => {
    if (shouldReduceMotion) return;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % HERO_SLIDES.length), 4200);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (heroProducts.length === 0) {
      setActiveProductIndex(0);
      return;
    }
    setActiveProductIndex((current) => current % heroProducts.length);
  }, [heroProducts.length]);

  useEffect(() => {
    if (heroProducts.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveProductIndex((current) => (current + 1) % heroProducts.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [heroProducts.length]);

  return (
    <section className="md-hero-shell relative isolate h-[960px] min-h-0 overflow-hidden text-white sm:h-[960px] lg:h-[900px]" aria-label="Recargas digitais em destaque">
      {HERO_SLIDES.map((slide, index) => (
        <motion.div key={slide.image} className="absolute inset-0" initial={false} animate={{ opacity: index === activeSlide ? 1 : 0, scale: index === activeSlide ? 1 : 1.035 }} transition={{ opacity: { duration: 1.1 }, scale: { duration: 5.3, ease: "linear" } }} aria-hidden={index !== activeSlide}>
          <div className="md-hero-image absolute inset-0 bg-cover bg-[65%_center] sm:bg-center" style={{ backgroundImage: `url('${slide.image}')` }} />
        </motion.div>
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.99)_0%,rgba(5,6,8,.91)_40%,rgba(5,6,8,.33)_72%,rgba(5,6,8,.08)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(245,183,33,.18),transparent_27%),radial-gradient(circle_at_18%_75%,rgba(238,60,45,.2),transparent_26%)]" />
      <div className="md-ambient-orb absolute -bottom-28 left-[34%] h-72 w-72 rounded-full bg-[#ee3c2d]/20 blur-3xl" />
      <div className="pointer-events-none absolute right-[4%] top-[12%] hidden select-none font-display text-[14rem] font-black leading-none tracking-[-.1em] text-white/[.035] xl:block">MD</div>
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#f8f6f0] to-transparent" />

      <div className="container relative z-10 box-border flex h-full min-h-0 items-center py-20 pb-56 lg:py-24 lg:pb-24">
        <div className="md-float absolute right-0 top-1/2 z-10 hidden -translate-y-1/2 lg:block xl:right-8"><img src={RECARGUINHA_POSES.homeHero} alt="Recarguinha no hero da MD Recargas" className="md-mascot-interactive h-[430px] w-[250px] object-contain drop-shadow-[0_22px_24px_rgba(0,0,0,.32)] xl:h-[520px] xl:w-[310px]" loading="eager" /></div>
        <div className="md-float absolute inset-x-0 bottom-4 z-10 flex justify-center lg:hidden"><img src={RECARGUINHA_POSES.homeHero} alt="Recarguinha" className="md-mascot-interactive h-52 w-36 object-contain opacity-95 drop-shadow-[0_16px_18px_rgba(0,0,0,.3)]" loading="lazy" /></div>
        <div className="md-hero-copy-frame relative h-[680px] w-full max-w-[650px] sm:h-[720px] lg:h-[800px] lg:w-[58%]">
          <AnimatePresence mode="wait">
            <motion.div key={active.image} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
            <motion.div initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .08, duration: .45 }} className="mb-6 inline-flex items-center gap-2 bg-[#f5b721] px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-black shadow-[7px_7px_0_rgba(238,60,45,.9)]"><Sparkles className="h-3.5 w-3.5" /> Recargas digitais em Angola</motion.div>
            <p className="font-display text-xl font-bold uppercase tracking-[.12em] text-[#f5b721] md:text-2xl">{active.eyebrow}</p>
            <h1 className="md-hero-title font-display mt-3 text-5xl font-black uppercase tracking-[-.055em] text-white sm:text-7xl md:text-[5rem] lg:text-[5.25rem] xl:text-[6rem]">
              {active.title.map((line) => <span key={line} className={`block ${line === active.accent ? "text-[#f5b721]" : ""}`}>{line}</span>)}
            </h1>
            <p className="mt-8 max-w-xl text-sm font-medium leading-7 text-white/78 sm:text-base sm:leading-8">{active.description}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/produtos"><Button className="md-gold-button md-hero-cta-primary h-14 w-full rounded-none px-7 text-[11px] font-black uppercase tracking-[0.14em] sm:w-auto">Ver produtos <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
              <Link href="/acompanhar-pedido"><Button variant="outline" className="md-outline-button md-hero-cta-secondary h-14 w-full rounded-none px-7 text-[11px] font-black uppercase tracking-[0.14em] sm:w-auto">Acompanhar pedido</Button></Link>
            </div>
            {activeHeroProduct && <AnimatePresence mode="wait" initial={false}><motion.div key={activeHeroProduct.slug} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: .28 }}><Link href={`/produto/${activeHeroProduct.slug}`} className="mt-11 inline-flex items-center gap-3 border-t border-white/20 pt-4 text-xs font-bold text-white/74 transition-colors hover:text-[#f5b721]" aria-live="polite"><span className="h-px w-10 bg-[#f5b721]" /> Em destaque: {activeHeroProduct.name} <ChevronRight className="h-4 w-4" /></Link></motion.div></AnimatePresence>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="absolute bottom-7 right-5 z-20 flex gap-2 sm:bottom-9 sm:right-9" role="tablist" aria-label="Escolher cena do destaque">
        {HERO_SLIDES.map((slide, index) => <button key={slide.image} type="button" onClick={() => setActiveSlide(index)} className={index === activeSlide ? "h-2 w-9 bg-[#f5b721] transition-all" : "h-2 w-2 bg-white/45 transition-all hover:bg-white"} aria-label={`Ver destaque ${index + 1}`} aria-current={index === activeSlide ? "true" : undefined} />)}
      </div>
    </section>
  );
}
