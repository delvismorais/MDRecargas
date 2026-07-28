import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatPrice } from "@/const";
import { ChevronDown, Search, Check } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface Variant {
  id: number;
  name: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  description?: string;
}

interface VariantSelectorGGMAXProps {
  variants: Variant[];
  selectedVariantId?: number;
  onSelectVariant: (variant: Variant) => void;
  productName: string;
}

export default function VariantSelectorGGMAX({
  variants,
  selectedVariantId,
  onSelectVariant,
  productName,
}: VariantSelectorGGMAXProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const selectedVariant = variants.find((v) => v.id === selectedVariantId);

  // Filtrar variantes baseado na busca
  const filteredVariants = useMemo(() => {
    if (!searchQuery.trim()) return variants;
    const query = searchQuery.toLowerCase();
    return variants.filter(
      (v) =>
        v.name.toLowerCase().includes(query) ||
        v.description?.toLowerCase().includes(query) ||
        v.sku?.toLowerCase().includes(query)
    );
  }, [variants, searchQuery]);

  if (!variants || variants.length === 0) {
    return null;
  }

  // Se houver apenas uma variante, mostrar simples
  if (variants.length === 1) {
    return (
      <div className="space-y-2">
        <label className="text-sm font-semibold text-foreground">Opção</label>
        <div className="bg-muted/50 border border-border rounded-lg p-3 text-sm">
          <div className="font-medium">{variants[0].name}</div>
          {variants[0].description && (
            <div className="text-xs text-muted-foreground mt-1">{variants[0].description}</div>
          )}
          <div className="text-primary font-semibold mt-2">
            {formatPrice(variants[0].price)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-foreground">Escolha uma Opção</label>

      {/* Selected Variant Display */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-card border border-border rounded-lg p-3 flex items-center justify-between hover:bg-muted/30 transition-colors text-left"
        whileHover={{ borderColor: "hsl(var(--primary))" }}
      >
        <div className="flex-1 min-w-0">
          {selectedVariant ? (
            <>
              <div className="font-medium text-sm truncate">{selectedVariant.name}</div>
              {selectedVariant.description && (
                <div className="text-xs text-muted-foreground truncate">
                  {selectedVariant.description}
                </div>
              )}
              <div className="text-primary font-semibold text-sm mt-1">
                {formatPrice(selectedVariant.price)}
              </div>
            </>
          ) : (
            <div className="text-muted-foreground text-sm">Selecione uma opção</div>
          )}
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="shrink-0 ml-2"
        >
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </motion.div>
      </motion.button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full max-w-md bg-card border border-border rounded-lg shadow-lg overflow-hidden"
            style={{ top: "auto" }}
          >
            {/* Search Input */}
            {variants.length > 5 && (
              <div className="p-3 border-b border-border bg-muted/20">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Buscar opção..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-8 text-sm"
                    autoFocus
                  />
                </div>
              </div>
            )}

            {/* Variants List */}
            <div className="max-h-[400px] overflow-y-auto">
              {filteredVariants.length > 0 ? (
                <div className="p-2 space-y-1">
                  {filteredVariants.map((variant, index) => {
                    const isSelected = selectedVariantId === variant.id;
                    const hasDiscount =
                      variant.originalPrice && variant.originalPrice > variant.price;

                    return (
                      <motion.button
                        key={variant.id}
                        onClick={() => {
                          onSelectVariant(variant);
                          setIsOpen(false);
                          setSearchQuery("");
                        }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(index * 0.03, 0.1) }}
                        className={`w-full text-left p-3 rounded-lg transition-all ${
                          isSelected
                            ? "bg-primary/10 border border-primary/30"
                            : "hover:bg-muted/50 border border-transparent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm flex items-center gap-2">
                              {variant.name}
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="bg-primary text-primary-foreground rounded-full p-0.5 shrink-0"
                                >
                                  <Check className="h-3 w-3" />
                                </motion.div>
                              )}
                            </div>
                            {variant.description && (
                              <div className="text-xs text-muted-foreground mt-0.5 truncate">
                                {variant.description}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-primary font-bold text-sm">
                              {formatPrice(variant.price)}
                            </div>
                            {hasDiscount && (
                              <div className="text-xs text-muted-foreground line-through">
                                {formatPrice(variant.originalPrice!)}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    Nenhuma opção encontrada
                  </p>
                </div>
              )}
            </div>

            {/* Footer Info */}
            <div className="p-2 border-t border-border bg-muted/20 text-xs text-muted-foreground text-center">
              {filteredVariants.length} de {variants.length} opção{variants.length !== 1 ? "s" : ""}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
