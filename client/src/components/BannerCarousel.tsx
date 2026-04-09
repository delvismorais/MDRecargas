import React, { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

interface BannerCarouselProps {
  banners: Banner[];
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true,
    duration: 30,
  }, [
    Autoplay({ delay: 4000, stopOnInteraction: false }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi && emblaApi.scrollTo(index), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi, setSelectedIndex]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
  }, [emblaApi, setScrollSnaps, onSelect]);

  // Preload next images for instant display
  useEffect(() => {
    if (banners.length > 1) {
      banners.forEach((banner) => {
        const img = new Image();
        img.src = banner.imageUrl;
      });
    }
  }, [banners]);

  if (!banners || banners.length === 0) return null;

  return (
    <section className="relative w-full max-w-[1200px] mx-auto px-0 md:px-4 mb-8 group">
      <div className="overflow-hidden rounded-none md:rounded-xl shadow-lg bg-muted" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              className="relative flex-[0_0_100%] min-w-0 aspect-[21/9] md:aspect-[3/1] lg:aspect-[3.5/1]"
            >
              {/* Link Wrapper */}
              {banner.linkUrl ? (
                <Link href={banner.linkUrl}>
                  <a className="block w-full h-full cursor-pointer">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      // Prioritize the first banner for LCP
                      fetchPriority={index === 0 ? "high" : "auto"}
                      loading={index === 0 ? "eager" : "lazy"}
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.02]"
                    />
                  </a>
                </Link>
              ) : (
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="w-full h-full object-cover"
                />
              )}

              {/* Text Overlay */}
              <AnimatePresence mode="wait">
                {selectedIndex === index && banner.title && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute bottom-4 left-4 md:bottom-8 md:left-8 pointer-events-none"
                  >
                    <h2 className="text-white text-lg md:text-2xl font-bold drop-shadow-md bg-black/30 px-3 py-1 rounded-md backdrop-blur-sm">
                      {banner.title}
                    </h2>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Arrows */}
      {banners.length > 1 && (
        <>
          <button
            onClick={scrollPrev}
            className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 flex items-center justify-center bg-black/20 hover:bg-black/50 text-white rounded-full transition-all opacity-0 group-hover:opacity-100 z-20 hidden md:flex"
            aria-label="Anterior"
          >
            <ChevronLeft className="h-5 w-5 md:h-6 md:h-6" />
          </button>
          <button
            onClick={scrollNext}
            className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 flex items-center justify-center bg-black/20 hover:bg-black/50 text-white rounded-full transition-all opacity-0 group-hover:opacity-100 z-20 hidden md:flex"
            aria-label="Próximo"
          >
            <ChevronRight className="h-5 w-5 md:h-6 md:h-6" />
          </button>
        </>
      )}

      {/* Indicators */}
      {banners.length > 1 && (
        <div className="absolute bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === selectedIndex
                  ? "bg-white w-6"
                  : "bg-white/40 hover:bg-white/60 w-1.5"
              }`}
              aria-label={`Ir para slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
