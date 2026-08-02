import { APP_LOGO, APP_TITLE, CONTACT_PHONE } from "@/const";
import { Button } from "@/components/ui/button";
import { Menu, Phone, ShoppingCart, User, LogOut, ChevronDown, Moon, Sun, X, Download } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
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
  { href: "/", label: "INÍCIO" },
  { href: "/produtos", label: "LOJA" },
  { href: "/blog", label: "BLOG" },
  { href: "/suporte", label: "SUPORTE" },
];

export default function Header() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, loading } = useAuth();
  const { totalItems } = useCart();
  const { theme, toggleTheme } = useTheme();
  const logoutMutation = trpc.auth.logout.useMutation();
  const utils = trpc.useUtils();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      await utils.auth.me.invalidate();
      toast.success("Desconectado com sucesso!");
      setLocation("/");
    } catch (error) {
      toast.error("Erro ao desconectar");
    }
  };

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <>
      {/* Top Bar - Social Links */}
      <div className="hidden md:block bg-slate-950 border-b border-slate-800 px-4 py-2">
        <div className="container flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>Follow us on</span>
            <div className="flex gap-2">
              <a href="#" className="hover:text-red-500 transition">f</a>
              <a href="#" className="hover:text-red-500 transition">𝕏</a>
              <a href="#" className="hover:text-red-500 transition">📷</a>
              <a href="#" className="hover:text-red-500 transition">▶</a>
              <a href="#" className="hover:text-red-500 transition">🎮</a>
            </div>
          </div>
          <a href="mailto:recargas@morasio.shop" className="hover:text-red-500 transition">
            recargas@morasio.shop
          </a>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-50 w-full bg-slate-900 border-b border-red-600/30 shadow-lg">
        <div className="container mx-auto px-4 flex h-16 items-center justify-between gap-4">
          {/* Logo - MD Recargas */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <img
              src={APP_LOGO}
              alt="MD Recargas"
              className="h-10 w-auto object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href}>
                <span
                  className={[
                    "text-sm font-bold tracking-wide transition-colors duration-200 cursor-pointer",
                    isActive(href)
                      ? "text-red-500"
                      : "text-slate-300 hover:text-red-500",
                  ].join(" ")}
                >
                  {label}
                </span>
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Login / User Menu */}

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-300 hover:text-red-500 gap-2 text-xs font-bold"
                  >
                    <span className="hidden sm:inline">{user?.firstName || user?.name}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700">
                  <DropdownMenuItem className="text-slate-300 hover:text-red-500">
                    <Link href="/perfil">
                      <span>Meu Perfil</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-slate-300 hover:text-red-500">
                    <Link href="/acompanhar-pedido">
                      <span>Acompanhar Pedido</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-slate-700" />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-red-500 hover:text-red-600 cursor-pointer"
                  >
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-slate-300 hover:text-red-500 text-xs font-bold"
                >
                  ENTRAR
                </Button>
              </Link>
            )}

            {/* Shopping Cart Button */}
            <Link href="/carrinho">
              <Button
                size="sm"
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold gap-2 rounded-none relative"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CARRINHO</span>
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-800 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </Button>
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-slate-300 hover:text-red-500 transition"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-slate-800 border-t border-slate-700"
            >
              <nav className="container py-4 flex flex-col gap-3">
                {NAV_LINKS.map(({ href, label }) => (
                  <Link key={href} href={href}>
                    <span
                      onClick={() => setMobileMenuOpen(false)}
                      className={[
                        "block px-3 py-2 text-sm font-bold tracking-wide transition-colors",
                        isActive(href)
                          ? "text-red-500"
                          : "text-slate-300 hover:text-red-500",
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
