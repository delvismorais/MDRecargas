import { useState, ReactNode, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_LOGO, APP_TITLE } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  LogOut,
  Home,
  Settings,
  Menu,
  X,
  Image,
  Tag,
  TrendingUp,
  FileText,
  Bell,
  Mail,
  Users,
  ChevronDown,
  ChevronRight,
  Search,
  Newspaper,
  MessageSquare,
  Share2,
  UserCog,
  BarChart2,
  CheckSquare,
  Megaphone,
  Layers,
} from "lucide-react";

interface AdminLayoutProps {
  children: ReactNode;
}

interface NavGroup {
  label: string;
  icon: React.ElementType;
  items: { href: string; label: string; icon: React.ElementType }[];
}

const navGroups: NavGroup[] = [
  {
    label: "Visão Geral",
    icon: LayoutDashboard,
    items: [
      { href: "/admin/dashboard", label: "Dashboard Vendas", icon: LayoutDashboard },
      { href: "/admin/blog-dashboard", label: "Dashboard Blog", icon: BarChart2 },
      { href: "/admin/estatisticas", label: "Estatísticas Posts", icon: TrendingUp },
    ],
  },
  {
    label: "Vendas",
    icon: ShoppingCart,
    items: [
      { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
      { href: "/admin/faturas", label: "Gerador de Faturas", icon: FileText },
      { href: "/admin/contador-vendas", label: "Contador de Vendas", icon: TrendingUp },
    ],
  },
  {
    label: "Catálogo",
    icon: Package,
    items: [
      { href: "/admin/produtos", label: "Produtos", icon: Package },
      { href: "/admin/categorias", label: "Categorias", icon: Tag },
      { href: "/admin/banners", label: "Banners", icon: Image },
      { href: "/admin/popups", label: "Popups", icon: Layers },
    ],
  },
  {
    label: "Blog & Conteúdo",
    icon: Newspaper,
    items: [
      { href: "/admin/blog", label: "Blog Posts", icon: Newspaper },
      { href: "/admin/aprovar-posts", label: "Aprovar Posts", icon: CheckSquare },
      { href: "/admin/aprovar-comentarios", label: "Aprovar Comentários", icon: CheckSquare },
      { href: "/admin/comentarios", label: "Gerenciar Comentários", icon: MessageSquare },
    ],
  },
  {
    label: "Marketing",
    icon: Megaphone,
    items: [
      { href: "/admin/marketing", label: "Marketing & Leads", icon: Megaphone },
      { href: "/admin/notificacoes", label: "Notificações", icon: Bell },
      { href: "/admin/email-generator", label: "Gerador de Emails", icon: Mail },
      { href: "/admin/redes-sociais", label: "Redes Sociais", icon: Share2 },
    ],
  },
  {
    label: "Usuários",
    icon: Users,
    items: [
      { href: "/admin/afiliados", label: "Gerenciar Afiliados", icon: Users },
      { href: "/admin/admins", label: "Gerenciar Admins", icon: UserCog },
    ],
  },
  {
    label: "Configurações",
    icon: Settings,
    items: [
      { href: "/admin/configuracoes", label: "Configurações do Site", icon: Settings },
      { href: "/admin/api-settings", label: "Configurações de APIs", icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const logoutMutation = trpc.auth.logout.useMutation();

  // Determinar qual grupo está ativo e abrir por padrão
  const activeGroup = useMemo(() => {
    for (const group of navGroups) {
      if (group.items.some((item) => item.href === location)) {
        return group.label;
      }
    }
    return navGroups[0].label;
  }, [location]);

  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set([activeGroup]));

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  // Filtro de pesquisa — achata todos os itens
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    return navGroups.flatMap((g) =>
      g.items.filter((item) => item.label.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Acesso Negado</h1>
          <p className="text-muted-foreground mb-4">
            Você não tem permissão para acessar esta área.
          </p>
          <Link href="/">
            <Button>Voltar para Início</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-border flex items-center justify-between flex-shrink-0">
        <Link href="/" onClick={() => setSidebarOpen(false)}>
          <div className="flex items-center gap-2 cursor-pointer">
            <img src={APP_LOGO} alt={APP_TITLE} className="h-8 w-auto" />
            <div>
              <p className="font-bold text-sm leading-tight">{APP_TITLE}</p>
              <p className="text-xs text-muted-foreground">Painel Admin</p>
            </div>
          </div>
        </Link>
        <button
          className="md:hidden p-1 hover:bg-muted rounded transition-colors"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Pesquisa */}
      <div className="px-3 py-3 border-b border-border flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Pesquisar menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-xs bg-muted border-0 focus-visible:ring-1"
          />
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {filteredItems ? (
          // Modo pesquisa — lista plana
          filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150 ${
                      isActive
                        ? "bg-primary text-primary-foreground font-medium"
                        : "text-foreground hover:bg-muted"
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </Link>
              );
            })
          ) : (
            <p className="text-xs text-muted-foreground px-3 py-4 text-center">
              Nenhum resultado encontrado
            </p>
          )
        ) : (
          // Modo normal — grupos accordion
          navGroups.map((group) => {
            const isOpen = openGroups.has(group.label);
            const hasActive = group.items.some((item) => item.href === location);

            return (
              <div key={group.label} className="mb-0.5">
                {/* Cabeçalho do grupo */}
                <button
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                    hasActive
                      ? "text-primary bg-primary/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  onClick={() => toggleGroup(group.label)}
                >
                  <group.icon className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1 text-left truncate">{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200" />
                  )}
                </button>

                {/* Itens do grupo */}
                <div
                  className={`overflow-hidden transition-all duration-200 ${
                    isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="ml-3 pl-3 border-l border-border space-y-0.5 py-1">
                    {group.items.map((item) => {
                      const isActive = location === item.href;
                      return (
                        <Link key={item.href} href={item.href}>
                          <button
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-all duration-150 ${
                              isActive
                                ? "bg-primary text-primary-foreground font-medium"
                                : "text-foreground/80 hover:text-foreground hover:bg-muted"
                            }`}
                            onClick={() => setSidebarOpen(false)}
                          >
                            <item.icon className="h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </nav>

      {/* Rodapé */}
      <div className="flex-shrink-0 px-3 py-3 border-t border-border space-y-1">
        <div className="px-2 py-1.5 mb-1">
          <p className="text-xs font-semibold text-foreground truncate">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        </div>
        <Link href="/">
          <button
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-foreground/80 hover:text-foreground hover:bg-muted transition-all duration-150"
            onClick={() => setSidebarOpen(false)}
          >
            <Home className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">Voltar ao Site</span>
          </button>
        </Link>
        <button
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-all duration-150 disabled:opacity-50"
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">
            {logoutMutation.isPending ? "Saindo..." : "Sair"}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden md:flex flex-col w-64 flex-shrink-0 bg-card border-r border-border sticky top-0 h-screen overflow-hidden">
        <SidebarContent />
      </aside>

      {/* ── Mobile Drawer Overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Mobile Drawer ── */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-card border-r border-border z-50 md:hidden flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 hover:bg-muted rounded-md transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <img src={APP_LOGO} alt={APP_TITLE} className="h-6 w-auto" />
            <span className="font-bold text-sm">{APP_TITLE}</span>
          </div>
          <div className="w-9" /> {/* Spacer para centralizar o logo */}
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="p-4 md:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
