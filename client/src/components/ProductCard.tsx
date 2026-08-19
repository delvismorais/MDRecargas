import { Link } from "wouter";
import { ArrowUpRight, Heart, Layers, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatPriceOrConsultation, hasPublishedPrice } from "@/const";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

export interface ProductVariant {
  id: number;
  productId: number;
  name: string;
  sku?: string | null;
  price: number;
  originalPrice?: number | null;
  description?: string | null;
  isActive: number;
  sortOrder: number;
}

interface ProductCardProps {
  id: number;
  name: string;
  slug: string;
  price: number;
  originalPrice?: number | null;
  imageUrl?: string | null;
  bonus?: string | null;
  shortDescription?: string | null;
  categoryName?: string;
  isFeatured?: boolean | number;
  salesCount?: number;
  variants?: ProductVariant[];
}

export default function ProductCard({
  id,
  name,
  slug,
  price,
  originalPrice,
  imageUrl,
  bonus,
  shortDescription,
  categoryName,
  isFeatured,
  variants: propVariants,
}: ProductCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const favoritesQuery = trpc.favorites.listIds.useQuery(undefined, { enabled: isAuthenticated, staleTime: 60 * 1000 });
  const toggleFavoriteMutation = trpc.favorites.toggle.useMutation();
  const isFavorite = favoritesQuery.data?.includes(id) || false;
  const { data: fetchedVariants } = trpc.products.getVariants.useQuery(id, { enabled: propVariants === undefined, staleTime: 5 * 60 * 1000 });
  const variants = propVariants ?? fetchedVariants ?? [];
  const activeVariants = variants.filter((variant) => variant.isActive === 1);
  const hasVariants = activeVariants.length > 0;
  const displayPrice = hasVariants ? Math.min(...activeVariants.map((variant) => variant.price)) : price;
  const displayOriginalPrice = hasVariants
    ? activeVariants.reduce((lowest, variant) => (variant.price < lowest.price ? variant : lowest), activeVariants[0])?.originalPrice ?? null
    : originalPrice;
  const priceIsPublished = hasPublishedPrice(displayPrice);
  const discount = priceIsPublished && displayOriginalPrice && displayOriginalPrice > displayPrice
    ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
    : 0;

  const handleFavorite = async (event: React.MouseEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Entre na sua conta para guardar produtos favoritos.");
      return;
    }
    try {
      const result = await toggleFavoriteMutation.mutateAsync({ productId: id });
      await Promise.all([utils.favorites.listIds.invalidate(), utils.favorites.list.invalidate()]);
      toast.success(result.favorite ? "Produto guardado nos favoritos." : "Produto removido dos favoritos.");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível atualizar os favoritos."));
    }
  };

  return (
    <Link href={`/produto/${slug}`} className="group block h-full">
      <motion.article
        whileHover={{ y: -5 }}
        transition={{ type: "spring", stiffness: 320, damping: 24 }}
        className="relative flex h-full flex-col border border-black/10 bg-[#fbfaf6] transition-shadow duration-300 hover:shadow-[7px_8px_0_rgba(23,23,23,.14)]"
      >
        <div className="relative aspect-[4/4.35] overflow-hidden bg-[#e7e3d9]">
          {!isLoaded && <div className="absolute inset-0 animate-pulse bg-black/10" />}
          <img
            src={imageUrl || "/placeholder-product.png"}
            alt={name}
            loading="lazy"
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0 ${isLoaded ? "opacity-100" : "opacity-0"}`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80" />

          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {discount > 0 && <span className="bg-[#ee3c2d] px-2 py-1 text-[9px] font-black uppercase tracking-[.1em] text-white">-{discount}%</span>}
            {isFeatured ? <span className="bg-[#f5b721] px-2 py-1 text-[9px] font-black uppercase tracking-[.1em] text-black">Popular</span> : null}
          </div>
          <span role="button" tabIndex={0} aria-label={isFavorite ? `Remover ${name} dos favoritos` : `Adicionar ${name} aos favoritos`} onClick={handleFavorite} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handleFavorite(event as unknown as React.MouseEvent<HTMLSpanElement>); } }} className={`absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center border border-white/60 bg-black/30 text-white backdrop-blur-sm transition-all hover:scale-105 ${isFavorite ? "bg-[#ee3c2d] text-white" : "group-hover:bg-[#f5b721] group-hover:text-black"}`}>
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </span>
          <span className="absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-between bg-white px-3 py-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span className="text-[9px] font-black uppercase tracking-[.12em] text-black">{hasVariants ? "Escolher opção" : "Ver produto"}</span>
            <ArrowUpRight className="h-4 w-4 text-[#ee3c2d]" />
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <div className="mb-2 flex min-h-4 items-center justify-between gap-2">
            <p className="truncate text-[9px] font-black uppercase tracking-[.14em] text-black/45">{categoryName || "Recarga digital"}</p>
            {hasVariants && <Layers className="h-3.5 w-3.5 shrink-0 text-[#ee3c2d]" />}
          </div>
          <h3 className="font-display line-clamp-2 text-2xl font-black uppercase leading-[.82] tracking-[-.025em] text-[#171717] sm:text-[1.65rem]">{name}</h3>
          {bonus ? (
            <Badge className="mt-3 w-fit rounded-none border-0 bg-[#f5b721]/25 px-2 py-1 text-[9px] font-black text-[#171717] hover:bg-[#f5b721]/25">
              <Star className="mr-1 h-3 w-3 fill-current" /> {bonus}
            </Badge>
          ) : shortDescription ? (
            <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-black/50">{shortDescription}</p>
          ) : <div className="flex-1" />}
          <div className="mt-4 flex items-end justify-between border-t border-black/10 pt-3">
            <div>
              {priceIsPublished && displayOriginalPrice && displayOriginalPrice > displayPrice && <p className="text-[10px] text-black/35 line-through">{formatPrice(displayOriginalPrice)}</p>}
              <AnimatePresence mode="wait">
                <motion.p
                  key={priceIsPublished ? displayPrice : "consultation"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className={`text-sm font-black tracking-tight ${priceIsPublished ? "text-[#ee3c2d]" : "text-black/55"}`}
                >
                  {priceIsPublished && hasVariants && <span className="mr-1 text-[9px] font-bold uppercase tracking-[.08em] text-black/40">Desde</span>}
                  {formatPriceOrConsultation(displayPrice)}
                </motion.p>
              </AnimatePresence>
            </div>
            <span className="flex h-8 w-8 items-center justify-center bg-[#171717] text-[#f5b721] transition-colors group-hover:bg-[#f5b721] group-hover:text-black"><ArrowUpRight className="h-4 w-4" /></span>
          </div>
        </div>
      </motion.article>
    </Link>
  );
}
