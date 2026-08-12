import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

interface Banner {
  id: number;
  title: string;
  description?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  order: number;
}

interface BannerCarouselProps { banners: Banner[]; }

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, duration: 28 }, [Autoplay({ delay: 4200, stopOnInteraction: false, stopOnMouseEnter: true })]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi]);
  const onSelect = useCallback(() => { if (emblaApi) setSelectedIndex(emblaApi.selectedScrollSnap()); }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => { emblaApi.off("select", onSelect); emblaApi.off("reInit", onSelect); };
  }, [emblaApi, onSelect]);

  if (!banners?.length) return null;

  return (
    <section className="group relative mx-auto w-full overflow-hidden border border-black/15 bg-[#171717] shadow-[10px_10px_0_rgba(23,23,23,.12)]" aria-label="Ofertas em destaque">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner, index) => {
            const content = <>
              <img src={banner.imageUrl} alt={banner.title} fetchPriority={index === 0 ? "high" : "auto"} loading={index === 0 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-[1800ms] ease-out group-hover:scale-[1.045]" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,6,8,.96),rgba(5,6,8,.66)_48%,rgba(5,6,8,.12))]" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_35%,rgba(245,183,33,.22),transparent_24%)]" />
              <AnimatePresence mode="wait">
                {selectedIndex === index && <motion.div key={banner.id} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .55, ease: [0.16, 1, .3, 1] }} className="relative z-10 flex min-h-[320px] max-w-2xl flex-col justify-end p-6 sm:min-h-[380px] sm:p-10 md:min-h-[420px] md:p-12">
                  <span className="mb-5 inline-flex w-fit items-center gap-2 bg-[#f5b721] px-3 py-2 text-[9px] font-black uppercase tracking-[.16em] text-black"><Sparkles className="h-3.5 w-3.5" /> Oferta dinâmica</span>
                  <h3 className="font-display max-w-xl text-5xl font-black uppercase leading-[.84] tracking-[-.045em] text-white sm:text-6xl md:text-7xl">{banner.title}</h3>
                  {banner.description && <p className="mt-5 max-w-md text-sm leading-7 text-white/72 sm:text-base">{banner.description}</p>}
                  {banner.linkUrl && <span className="mt-7 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.15em] text-[#f5b721]">Ver promoção <ArrowRight className="h-4 w-4" /></span>}
                </motion.div>}
              </AnimatePresence>
              <span className="absolute bottom-6 right-6 z-10 hidden font-display text-7xl font-black leading-none tracking-[-.08em] text-white/10 sm:block">0{index + 1}</span>
            </>;

            return <div key={banner.id} className="relative min-w-0 flex-[0_0_100%]">{banner.linkUrl ? <Link href={banner.linkUrl} className="block h-full">{content}</Link> : content}</div>;
          })}
        </div>
      </div>

      {banners.length > 1 && <>
        <button onClick={scrollPrev} className="absolute right-14 top-5 z-20 hidden h-10 w-10 items-center justify-center border border-white/30 bg-black/35 text-white transition-colors hover:bg-[#f5b721] hover:text-black sm:flex" aria-label="Banner anterior"><ChevronLeft className="h-5 w-5" /></button>
        <button onClick={scrollNext} className="absolute right-5 top-5 z-20 hidden h-10 w-10 items-center justify-center border border-white/30 bg-black/35 text-white transition-colors hover:bg-[#f5b721] hover:text-black sm:flex" aria-label="Próximo banner"><ChevronRight className="h-5 w-5" /></button>
        <div className="absolute bottom-5 right-5 z-20 flex gap-2 sm:bottom-7 sm:right-8">{scrollSnaps.map((_, index) => <button key={index} onClick={() => scrollTo(index)} className={index === selectedIndex ? "h-2 w-8 bg-[#f5b721]" : "h-2 w-2 bg-white/45 hover:bg-white"} aria-label={`Ir para banner ${index + 1}`} />)}</div>
      </>}
    </section>
  );
}
