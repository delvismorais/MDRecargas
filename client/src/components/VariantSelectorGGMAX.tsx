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

export default function VariantSelectorGGMAX({ variants, selectedVariantId, onSelectVariant }: VariantSelectorGGMAXProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId);
  const filteredVariants = useMemo(() => {
    if (!searchQuery.trim()) return variants;
    const query = searchQuery.toLowerCase();
    return variants.filter((variant) => variant.name.toLowerCase().includes(query) || variant.description?.toLowerCase().includes(query) || variant.sku?.toLowerCase().includes(query));
  }, [searchQuery, variants]);

  if (!variants.length) return null;

  if (variants.length === 1) {
    const variant = variants[0];
    return (
      <div className="border border-black/15 bg-white p-3">
        <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold text-[#171717]">{variant.name}</p>{variant.description && <p className="mt-1 text-xs text-black/55">{variant.description}</p>}</div><span className="text-sm font-black text-[#ee3c2d]">{formatPrice(variant.price)}</span></div>
      </div>
    );
  }

  return (
    <div className="relative">
      <motion.button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        whileTap={{ scale: 0.995 }}
        className="flex w-full items-center justify-between border border-black/20 bg-white p-3 text-left transition-colors hover:border-[#171717]"
      >
        <div className="min-w-0 flex-1">
          {selectedVariant ? <><p className="truncate text-sm font-bold text-[#171717]">{selectedVariant.name}</p>{selectedVariant.description && <p className="mt-0.5 truncate text-xs text-black/50">{selectedVariant.description}</p>}<p className="mt-1 text-sm font-black text-[#ee3c2d]">{formatPrice(selectedVariant.price)}</p></> : <p className="text-sm text-black/45">Selecione uma opção</p>}
        </div>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center bg-[#171717] text-[#f5b721]"><ChevronDown className="h-4 w-4" /></motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="absolute z-50 mt-2 w-full overflow-hidden border border-black/20 bg-[#fbfaf6] shadow-[7px_8px_0_rgba(23,23,23,.15)]"
          >
            {variants.length > 5 && <div className="border-b border-black/10 p-3"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" /><Input type="text" placeholder="Buscar opção..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="h-9 rounded-none border-black/15 bg-white pl-9 text-sm" autoFocus /></div></div>}
            <div className="max-h-80 overflow-y-auto p-1.5">
              {filteredVariants.length ? filteredVariants.map((variant, index) => {
                const isSelected = selectedVariantId === variant.id;
                const hasDiscount = variant.originalPrice && variant.originalPrice > variant.price;
                return (
                  <motion.button
                    type="button"
                    key={variant.id}
                    onClick={() => { onSelectVariant(variant); setIsOpen(false); setSearchQuery(""); }}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(index * 0.025, 0.12) }}
                    className={`flex w-full items-start justify-between gap-3 border p-3 text-left transition-colors ${isSelected ? "border-[#ee3c2d] bg-[#ee3c2d]/[.07]" : "border-transparent hover:border-black/15 hover:bg-black/[.035]"}`}
                  >
                    <div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-sm font-bold text-[#171717]">{variant.name}{isSelected && <span className="flex h-4 w-4 items-center justify-center bg-[#ee3c2d] text-white"><Check className="h-3 w-3" /></span>}</p>{variant.description && <p className="mt-0.5 truncate text-xs text-black/50">{variant.description}</p>}</div>
                    <div className="shrink-0 text-right"><p className="text-sm font-black text-[#ee3c2d]">{formatPrice(variant.price)}</p>{hasDiscount && <p className="text-[10px] text-black/35 line-through">{formatPrice(variant.originalPrice!)}</p>}</div>
                  </motion.button>
                );
              }) : <p className="p-7 text-center text-sm text-black/45">Nenhuma opção encontrada.</p>}
            </div>
            <div className="border-t border-black/10 bg-[#f0ede4] px-3 py-2 text-center text-[10px] font-bold uppercase tracking-[.1em] text-black/45">{filteredVariants.length} de {variants.length} opções</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
