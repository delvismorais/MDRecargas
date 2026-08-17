import { useState, useEffect, useRef } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { formatPriceOrConsultation, hasPublishedPrice, formatPrice } from "@/const";
import { useDebounce } from "@/hooks/useDebounce";

interface ProductSearchProps {
  placeholder?: string;
  className?: string;
}

export default function ProductSearch({ 
  placeholder = "Buscar jogos, recargas...", 
  className = "" 
}: ProductSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  const debouncedQuery = useDebounce(query, 300);
  
  const { data: results, isLoading } = trpc.search.products.useQuery(
    { query: debouncedQuery, limit: 5 },
    { enabled: debouncedQuery.length >= 2 }
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Open dropdown when there are results
  useEffect(() => {
    if (results && results.length > 0 && debouncedQuery.length >= 2) {
      setIsOpen(true);
    }
  }, [results, debouncedQuery]);

  const handleClear = () => {
    setQuery("");
    setIsOpen(false);
  };

  const handleResultClick = () => {
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results && results.length > 0 && debouncedQuery.length >= 2) {
              setIsOpen(true);
            }
          }}
          className="pl-10 pr-10 h-12 text-base bg-white dark:bg-card border-2 focus:border-primary"
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}
      </div>

      {/* Dropdown Results */}
      {isOpen && results && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border-2 border-border rounded-lg shadow-xl z-50 max-h-[400px] overflow-y-auto">
          <div className="p-2">
            <p className="text-xs text-muted-foreground px-3 py-2">
              {results.length} {results.length === 1 ? "resultado encontrado" : "resultados encontrados"}
            </p>
            <div className="space-y-1">
              {results.map((product) => (
                <Link
                  key={product.id}
                  href={`/produto/${product.slug}`}
                  onClick={handleResultClick}
                >
                  <div className="flex items-center gap-3 p-3 rounded-md hover:bg-muted transition-colors cursor-pointer">
                    <div className="w-12 h-12 rounded-md overflow-hidden flex-shrink-0 bg-muted">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Search className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm truncate">
                        {product.name}
                      </h4>
                      {product.shortDescription && (
                        <p className="text-xs text-muted-foreground truncate">
                          {product.shortDescription}
                        </p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`font-bold text-sm ${hasPublishedPrice(product.price) ? "text-primary" : "text-muted-foreground"}`}>
                        {formatPriceOrConsultation(product.price)}
                      </p>
                      {hasPublishedPrice(product.price) && product.originalPrice && product.originalPrice > product.price && (
                        <p className="text-xs text-muted-foreground line-through">
                          {formatPrice(product.originalPrice)}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          
          {/* View All Results Link */}
          <div className="border-t border-border p-3">
            <Link href={`/produtos?busca=${encodeURIComponent(query)}`} onClick={handleResultClick}>
              <Button variant="ghost" className="w-full">
                Ver todos os resultados para "{query}"
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* No Results */}
      {isOpen && results && results.length === 0 && debouncedQuery.length >= 2 && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border-2 border-border rounded-lg shadow-xl z-50 p-6 text-center">
          <Search className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium mb-1">Nenhum resultado encontrado</p>
          <p className="text-xs text-muted-foreground">
            Tente buscar por outro termo ou explore nossas categorias
          </p>
          <Link href="/produtos">
            <Button variant="outline" className="mt-4">
              Ver Todos os Produtos
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
