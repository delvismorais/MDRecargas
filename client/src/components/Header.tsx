import { APP_LOGO_DARK, CONTACT_EMAIL } from "@/const";
import { Button } from "@/components/ui/button";
import { Menu, ShoppingCart, ChevronDown, X, Search, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useCart } from "@/contexts/CartContext";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_LINKS = [
  { href: "/", label: "Início" },
  { href: "/produtos", label: "Recargas" },
  { href: "/blog", label: "Novidades" },
  { href: "/suporte", label: "Suporte" },
];

export default function Header() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { totalItems } = useCart();
  const logoutMutation = trpc.auth.logout.useMutation();
  const utils = trpc.useUtils();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      await utils.auth.me.invalidate();
      toast.success("Sessão encerrada com sucesso!");
      setLocation("/");
    } catch {
      toast.error("Não foi possível encerrar a sessão.");
    }
  };

  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));

  return (
    <>
      <div className="hidden lg:block bg-[#161616] text-white">
        <div className="container flex h-9 items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">
          <span>Recargas digitais rápidas, seguras e verificadas</span>
          <a href={`mailto:${CONTACT_EMAIL}`} className="transition-colors hover:text-[#f5b721]">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f8f6f0]/95 backdrop-blur-xl">
        <div className="container flex h-[74px] items-center justify-between gap-3 lg:h-[88px]">
          <Link href="/" className="flex shrink-0 items-center" aria-label="MD Recargas — página inicial">
            <img src={APP_LOGO_DARK} alt="MD Recargas" className="h-[3.55rem] w-auto object-contain lg:h-[4.15rem]" />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex xl:gap-9" aria-label="Navegação principal">
            {NAV_LINKS.map(({ href, label }, index) => (
              <Link key={href} href={href}>
                <span
                  className={[
                    "group relative cursor-pointer py-8 text-[11px] font-black uppercase tracking-[0.13em] transition-colors",
                    isActive(href) ? "text-[#111111]" : "text-[#545454] hover:text-[#111111]",
                  ].join(" ")}
                >
                  {label}
                  {index === 1 && (
                    <span className="absolute -right-3 -top-1 rounded-sm bg-[#ee3c2d] px-1 py-0.5 text-[7px] font-black tracking-normal text-white">
                      HOT
                    </span>
                  )}
                  <span className={[
                    "absolute inset-x-0 -bottom-[1px] h-1 origin-left bg-[#f5b721] transition-transform duration-300",
                    isActive(href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  ].join(" ")} />
                </span>
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link href="/produtos" aria-label="Pesquisar produtos">
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-none text-[#181818] hover:bg-[#f5b721] hover:text-black">
                <Search className="h-[18px] w-[18px]" />
              </Button>
            </Link>

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-none text-[#181818] hover:bg-[#f5b721] hover:text-black" aria-label="Menu do utilizador">
                    <UserRound className="h-[18px] w-[18px]" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52 rounded-none border-[#2a2a2a] bg-[#171717] p-2 text-white">
                  <div className="px-2 py-2 text-xs font-semibold text-white/60">Olá, {user?.firstName || user?.name || "Cliente"}</div>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-none text-white focus:bg-[#f5b721] focus:text-black">
                    <Link href="/perfil">Meu Perfil</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-none text-white focus:bg-[#f5b721] focus:text-black">
                    <Link href="/acompanhar-pedido">Acompanhar Pedido</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/15" />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer rounded-none text-[#f5b721] focus:bg-[#f5b721] focus:text-black">
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/login" aria-label="Entrar">
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-none text-[#181818] hover:bg-[#f5b721] hover:text-black">
                  <UserRound className="h-[18px] w-[18px]" />
                </Button>
              </Link>
            )}

            <Link href="/carrinho" className="relative">
              <Button className="h-10 rounded-none bg-[#1a1a1a] px-3 text-[10px] font-black uppercase tracking-[0.12em] text-white hover:bg-[#f5b721] hover:text-black sm:px-4">
                <ShoppingCart className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Carrinho</span>
              </Button>
              {totalItems > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ee3c2d] px-1 text-[10px] font-black text-white shadow-md">
                  {totalItems > 9 ? "9+" : totalItems}
                </span>
              )}
            </Link>

            <button
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="ml-1 flex h-10 w-10 items-center justify-center border border-black/10 text-[#181818] transition-colors hover:bg-[#f5b721] lg:hidden"
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-black/10 bg-[#f8f6f0] lg:hidden"
            >
              <nav className="container grid gap-1 py-4" aria-label="Navegação móvel">
                {NAV_LINKS.map(({ href, label }) => (
                  <Link key={href} href={href}>
                    <span
                      onClick={() => setMobileMenuOpen(false)}
                      className={[
                        "block border-l-4 px-4 py-3 text-xs font-black uppercase tracking-[0.13em] transition-colors",
                        isActive(href)
                          ? "border-[#f5b721] bg-[#171717] text-white"
                          : "border-transparent text-[#343434] hover:border-[#f5b721] hover:bg-black/5",
                      ].join(" ")}
                    >
                      {label}
                    </span>
                  </Link>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
