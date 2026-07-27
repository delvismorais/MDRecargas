import { motion } from "framer-motion";
import { formatPrice } from "@/const";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";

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

interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariantId: number | null;
  onSelect: (variant: ProductVariant) => void;
  compact?: boolean; // compact mode for ProductCard
}

export default function VariantSelector({
  variants,
  selectedVariantId,
  onSelect,
  compact = false,
}: VariantSelectorProps) {
  const activeVariants = variants.filter((v) => v.isActive === 1);
  if (activeVariants.length === 0) return null;

  return (
    <div className={compact ? "flex flex-wrap gap-1.5" : "flex flex-wrap gap-2"}>
      {activeVariants.map((variant) => {
        const isSelected = selectedVariantId === variant.id;
        const discount =
          variant.originalPrice && variant.originalPrice > variant.price
            ? Math.round(
                ((variant.originalPrice - variant.price) / variant.originalPrice) * 100
              )
            : 0;

        return (
          <motion.button
            key={variant.id}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelect(variant);
            }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className={[
              "relative rounded-lg border transition-all duration-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              compact
                ? "px-2.5 py-1.5 text-xs"
                : "px-3 py-2 text-sm",
              isSelected
                ? "border-primary bg-primary/10 text-primary font-semibold shadow-md shadow-primary/20"
                : "border-border bg-card hover:border-primary/50 hover:bg-primary/5 text-foreground",
            ].join(" ")}
          >
            {/* Selected check */}
            {isSelected && (
              <span className="absolute -top-1.5 -right-1.5 bg-primary rounded-full p-0.5">
                <Check className="h-2.5 w-2.5 text-white" />
              </span>
            )}

            <span className="block font-medium leading-tight">{variant.name}</span>

            {!compact && (
              <span className="flex items-center gap-1.5 mt-0.5">
                <span className={`font-bold ${isSelected ? "text-primary" : "text-foreground"}`}>
                  {formatPrice(variant.price)}
                </span>
                {discount > 0 && (
                  <Badge
                    variant="destructive"
                    className="text-[9px] px-1 py-0 h-4 leading-none"
                  >
                    -{discount}%
                  </Badge>
                )}
              </span>
            )}

            {compact && (
              <span className={`block text-[10px] mt-0.5 font-bold ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
                {formatPrice(variant.price)}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
