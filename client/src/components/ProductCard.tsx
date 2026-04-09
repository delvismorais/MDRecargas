import { Link } from "wouter";
import { ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/const";
import { useState } from "react";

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
      <div className="group bg-white rounded-lg border border-border/50 overflow-hidden hover:shadow-lg transition-all duration-300 h-full flex flex-col">
        {/* Image container */}
        <div className="relative aspect-square overflow-hidden bg-muted">
          {/* Skeleton/Placeholder background */}
          {!isLoaded && (
            <div className="absolute inset-0 animate-pulse bg-muted-foreground/10" />
          )}
          
          <img
            src={imageUrl || "/placeholder-product.png"}
            alt={name}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
            className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-700 ${
              isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          />
          
          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {discount > 0 && (
              <Badge className="bg-destructive text-destructive-foreground">
                -{discount}%
              </Badge>
            )}
            {isFeatured && (
              <Badge className="bg-primary text-primary-foreground">Destaque</Badge>
            )}
          </div>

          {/* Add to cart button overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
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
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          {categoryName && (
            <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide">
              {categoryName}
            </p>
          )}
          <h3 className="font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
            {name}
          </h3>
          
          {bonus && (
            <Badge variant="secondary" className="mb-2 w-fit">
              <Star className="h-3 w-3 mr-1" />
              {bonus}
            </Badge>
          )}
          
          {shortDescription && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3 flex-1">
              {shortDescription}
            </p>
          )}
          
          <div className="mt-auto flex items-baseline gap-2">
            <span className="text-lg font-semibold text-primary">
              {formatPrice(price)}
            </span>
            {originalPrice && originalPrice > price && (
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
