import { Link } from "wouter";
import { ShoppingCart, Star, TrendingUp, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/const";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";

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
  /** Pass pre-fetched variants to avoid extra requests (optional) */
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
  salesCount,
  variants: propVariants,
}: ProductCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  // Fetch variants only if not passed as props — used to determine "A partir de" price
  const { data: fetchedVariants } = trpc.products.getVariants.useQuery(id, {
    enabled: propVariants === undefined,
    staleTime: 5 * 60 * 1000,
  });

  const variants = propVariants ?? fetchedVariants ?? [];
  const activeVariants = variants.filter((v) => v.isActive === 1);
  const hasVariants = activeVariants.length > 0;

  // Effective price for display: lowest variant price or product price
  const displayPrice = hasVariants
    ? Math.min(...activeVariants.map((v) => v.price))
    : price;

  const displayOriginalPrice = hasVariants
    ? (() => {
        const minVariant = activeVariants.reduce((min, v) => v.price < min.price ? v : min, activeVariants[0]);
        return minVariant?.originalPrice ?? null;
      })()
    : originalPrice;

  const discount =
    displayOriginalPrice && displayOriginalPrice > displayPrice
      ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
      : 0;

  return (
    <Link href={`/produto/${slug}`}>
      <motion.div
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="group bg-card rounded-xl border border-border/50 overflow-hidden hover:shadow-2xl hover:shadow-primary/10 transition-shadow duration-500 h-full flex flex-col cursor-pointer"
      >
        {/* Image container */}
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {!isLoaded && (
            <div className="absolute inset-0 animate-pulse bg-muted-foreground/10" />
          )}

          <motion.img
            src={imageUrl || "/placeholder-product.png"}
            alt={name}
            loading="lazy"
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.5, ease: [0.33, 1, 0.68, 1] }}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              isLoaded ? "opacity-100" : "opacity-0"
            }`}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />

          {/* Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
            <AnimatePresence>
              {discount > 0 && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-destructive text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm"
                >
                  -{discount}%
                </motion.div>
              )}
              {isFeatured && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm"
                >
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Popular
                </motion.div>
              )}
              {hasVariants && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 }}
                  className="bg-accent/90 text-accent-foreground text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm"
                >
                  <Layers className="h-3 w-3 mr-1" />
                  {activeVariants.length} opções
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Hover overlay button */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileHover={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end justify-center pointer-events-none"
          >
            <Button
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg pointer-events-auto transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = `/produto/${slug}`;
              }}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              {hasVariants ? "Escolher Opção" : "Comprar Agora"}
            </Button>
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-3.5 flex-1 flex flex-col bg-card">
          {categoryName && (
            <p className="text-[10px] font-bold mb-1 uppercase tracking-widest" style={{ color: 'var(--card-text-primary)' }}>
              {categoryName}
            </p>
          )}
          <h3 className="font-semibold line-clamp-2 transition-colors mb-2 text-sm md:text-base leading-snug" style={{ color: 'var(--card-text-primary)' }}>
            {name}
          </h3>

          {bonus && (
            <Badge
              variant="secondary"
              className="mb-2 w-fit bg-accent/10 text-accent-foreground border-none text-[10px]"
            >
              <Star className="h-3 w-3 mr-1 fill-current" />
              {bonus}
            </Badge>
          )}

          {/* Short description — only shown when no variants */}
          {!hasVariants && shortDescription && (
            <p className="text-xs line-clamp-2 mb-3 flex-1" style={{ color: 'var(--card-text-secondary)' }}>
              {shortDescription}
            </p>
          )}

          {/* Spacer to push price to bottom when no description */}
          {(hasVariants || !shortDescription) && <div className="flex-1" />}

          <div className="mt-auto flex items-center justify-between">
            <div className="flex flex-col">
              {displayOriginalPrice && displayOriginalPrice > displayPrice && (
                <span className="text-[10px] line-through" style={{ color: 'var(--card-text-muted)' }}>
                  {formatPrice(displayOriginalPrice)}
                </span>
              )}
              <AnimatePresence mode="wait">
                <motion.span
                  key={displayPrice}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className="text-lg font-bold text-primary tracking-tight"
                >
                  {hasVariants && (
                    <span className="text-xs font-normal text-muted-foreground mr-1">A partir de</span>
                  )}
                  {formatPrice(displayPrice)}
                </motion.span>
              </AnimatePresence>
            </div>

            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="bg-muted p-2 rounded-full text-muted-foreground group-hover:bg-primary group-hover:text-white transition-colors duration-300"
            >
              <ShoppingCart className="h-4 w-4" />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
