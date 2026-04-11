import { Link } from "wouter";
import { ShoppingCart, Star, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/const";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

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
}: ProductCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  
  const discount = originalPrice && originalPrice > price
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  return (
    <Link href={`/produto/${slug}`}>
      <motion.div 
        whileHover={{ y: -8 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="group bg-white rounded-xl border border-border/50 overflow-hidden hover:shadow-2xl hover:shadow-primary/10 transition-shadow duration-500 h-full flex flex-col"
      >
        {/* Image container */}
        <div className="relative aspect-square overflow-hidden bg-muted">
          {/* Skeleton/Placeholder background */}
          {!isLoaded && (
            <div className="absolute inset-0 animate-pulse bg-muted-foreground/10" />
          )}
          
          <motion.img
            src={imageUrl || "/placeholder-product.png"}
            alt={name}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.6, ease: [0.33, 1, 0.68, 1] }}
            className={`w-full h-full object-cover ${
              isLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
          
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            <AnimatePresence>
              {discount > 0 && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-destructive text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm"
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
            </AnimatePresence>
          </div>

          {/* Add to cart button overlay */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileHover={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end justify-center pointer-events-none"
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
              Comprar Agora
            </Button>
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col bg-white">
          {categoryName && (
            <p className="text-[10px] text-primary font-bold mb-1 uppercase tracking-widest">
              {categoryName}
            </p>
          )}
          <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2 text-sm md:text-base leading-snug">
            {name}
          </h3>
          
          {bonus && (
            <Badge variant="secondary" className="mb-2 w-fit bg-accent/10 text-accent-foreground border-none text-[10px]">
              <Star className="h-3 w-3 mr-1 fill-current" />
              {bonus}
            </Badge>
          )}
          
          {shortDescription && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-4 flex-1">
              {shortDescription}
            </p>
          )}
          
          <div className="mt-auto flex items-center justify-between">
            <div className="flex flex-col">
              {originalPrice && originalPrice > price && (
                <span className="text-[10px] text-muted-foreground line-through decoration-destructive/50">
                  {formatPrice(originalPrice)}
                </span>
              )}
              <span className="text-lg font-bold text-primary tracking-tight">
                {formatPrice(price)}
              </span>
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
