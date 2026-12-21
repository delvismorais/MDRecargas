import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Store,
} from "lucide-react";

const FEED_PATH = "/feeds/chatgpt-products.jsonl.gz";

type FeedStatus = {
  authenticated: boolean;
  feedUrl: string;
  valid: boolean;
  productCount: number;
  recordCount: number;
  skippedProducts: number;
  errors: string[];
  generatedAt: string;
  compressedSize: number;
  format: string;
  currency: string;
  storeCountry: string;
  marketSupportedByStandardFeed: boolean;
  standardMarkets: string[];
  marketWarning: string;
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function formatDate(value?: string): string {
  if (!value) return "Ainda não validado";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Ainda não validado"
    : date.toLocaleString("pt-AO", { dateStyle: "medium", timeStyle: "short" });
}

async function readJson(response: Response): Promise<any> {
  return response.json().catch(() => ({}));
}

export default function ProductFeedManager() {
  const [authState, setAuthState] = useState<"checking" | "login" | "ready">("checking");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [pageError, setPageError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<FeedStatus | null>(null);

  const refreshStatus = async () => {
    setIsRefreshing(true);
    setPageError("");

    try {
      const response = await fetch("/api/product-feed/status", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await readJson(response);

      if (response.status === 401) {
        setStatus(null);
        setAuthState("login");
        throw new Error("A sessão expirou. Inicia sessão novamente.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Não foi possível validar o feed.");
      }

      setStatus(data as FeedStatus);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Erro ao consultar o feed.");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        const response = await fetch("/api/product-feed/auth/session", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = await readJson(response);

        if (!mounted) return;

        if (response.ok && data.authenticated) {
          setAuthState("ready");
          await refreshStatus();
        } else {
          setAuthState("login");
        }
      } catch {
        if (mounted) {
          setAuthState("login");
          setLoginError("Não foi possível contactar o servidor. Tenta novamente.");
        }
      }
    };

    void checkSession();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");

    try {
      const response = await fetch("/api/product-feed/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(data.error || "Não foi possível iniciar sessão.");
      }

      setPassword("");
      setAuthState("ready");
      await refreshStatus();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Erro ao iniciar sessão.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/product-feed/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setStatus(null);
      setPassword("");
      setAuthState("login");
    }
  };

  const feedUrl =
    status?.feedUrl ||
    (typeof window !== "undefined" ? new URL(FEED_PATH, window.location.origin).toString() : FEED_PATH);

  const copyFeedUrl = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setPageError("Não foi possível copiar automaticamente. Selecciona e copia o URL apresentado.");
    }
  };

  if (authState === "checking") {
    return (
      <main className="min-h-screen bg-[#09090b] text-white flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-red-500" />
          A verificar a sessão segura…
        </div>
      </main>
    );
  }

  if (authState === "login") {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#09090b] text-white flex items-center justify-center px-4 py-12">
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-red-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />

        <section className="relative w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl shadow-red-950/30">
              <img src="/logo.png" alt="MD Recargas" className="h-full w-full object-contain p-2" />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-red-400">MD Recargas</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Gestor do Product Feed</h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-400">
              Área privada para gerir e validar o catálogo enviado à descoberta de produtos do ChatGPT.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold">Autenticação necessária</h2>
                <p className="text-xs text-zinc-500">Introduz as credenciais de acesso.</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="feed-username" className="mb-2 block text-sm font-medium text-zinc-300">
                  Utilizador
                </label>
                <input
                  id="feed-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Nome de utilizador"
                  className="h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15"
                />
              </div>

              <div>
                <label htmlFor="feed-password" className="mb-2 block text-sm font-medium text-zinc-300">
                  Senha
                </label>
                <input
                  id="feed-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="A tua senha"
                  className="h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-red-500/70 focus:ring-2 focus:ring-red-500/15"
                />
              </div>

              {loginError && (
                <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-3 text-sm text-red-300">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn || !username.trim() || !password}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {isLoggingIn ? "A autenticar…" : "Entrar no gestor"}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2 border-t border-white/10 pt-5 text-xs leading-5 text-zinc-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              Sessão privada, cookie protegido e limite automático de tentativas de acesso.
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-zinc-600">MD Recargas · Área restrita</p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090b] text-white">
      <header className="border-b border-white/10 bg-black/30">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
              <img src="/logo.png" alt="MD Recargas" className="h-full w-full object-contain p-1.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-red-400">MD Recargas</p>
              <h1 className="truncate text-base font-bold sm:text-lg">Gestor do Product Feed</h1>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-white sm:px-4 sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Terminar sessão</span>
            <span className="sm:hidden">Sair</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-red-300">
              <Store className="h-3.5 w-3.5" />
              Catálogo de produtos
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Feed para ChatGPT</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Um endereço estável para entregar automaticamente os produtos activos da MD Recargas.
            </p>
          </div>
          <button
            onClick={() => void refreshStatus()}
            disabled={isRefreshing}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-white/10 bg-white/[0.04] px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:opacity-50 sm:self-auto"
          >
            {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Validar feed agora
          </button>
        </section>

        {pageError && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/70 shadow-xl shadow-black/20">
          <div className="border-b border-white/10 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                <FileArchive className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">URL directo do feed</h3>
                <p className="text-xs text-zinc-500">Formato JSONL comprimido com Gzip · UTF-8</p>
              </div>
              <div className="ml-auto hidden items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" />
                HTTPS
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/40 px-4 py-3">
                <p className="break-all font-mono text-xs leading-6 text-zinc-200 sm:text-sm">{feedUrl}</p>
              </div>
              <button
                onClick={() => void copyFeedUrl()}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copiado" : "Copiar URL"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={feedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-4 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06]"
              >
                <ExternalLink className="h-4 w-4" />
                Abrir URL
              </a>
              <a
                href={feedUrl}
                download="md-recargas-chatgpt-products.jsonl.gz"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-4 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06]"
              >
                <Download className="h-4 w-4" />
                Descarregar ficheiro
              </a>
            </div>
          </div>

          <div className="px-5 py-4 text-xs leading-5 text-zinc-500 sm:px-7">
            <span className="font-semibold text-zinc-300">Importante:</span> a página de gestão exige login, mas este URL do ficheiro é público de propósito para o portal de comerciantes conseguir recolher o catálogo. O ficheiro contém apenas informação pública dos produtos activos, nunca dados de clientes.
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Store className="h-4 w-4" /> Produtos activos
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">{status?.productCount ?? "—"}</p>
            <p className="mt-1 text-xs text-zinc-500">Produtos na base de dados</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <FileArchive className="h-4 w-4" /> Registos no feed
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">{status?.recordCount ?? "—"}</p>
            <p className="mt-1 text-xs text-zinc-500">Inclui variantes exportadas</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Activity className="h-4 w-4" /> Tamanho comprimido
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">{formatBytes(status?.compressedSize ?? 0)}</p>
            <p className="mt-1 text-xs text-zinc-500">Ficheiro Gzip gerado</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <RefreshCw className="h-4 w-4" /> Última validação
            </div>
            <p className="mt-3 text-sm font-semibold leading-6">{formatDate(status?.generatedAt)}</p>
            <p className="mt-1 text-xs text-zinc-500">Actualizado a cada leitura do URL</p>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className={
                "flex h-11 w-11 items-center justify-center rounded-xl " +
                (status?.valid && status.marketSupportedByStandardFeed ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400")
              }>
                {status?.valid && status.marketSupportedByStandardFeed ? <CheckCircle2 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
              </div>
              <div>
                <h3 className="font-semibold">Estado de validação</h3>
                <p className="text-xs text-zinc-500">Verificação dos campos necessários antes da entrega.</p>
              </div>
            </div>
            <span className={
              "inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold " +
              (status?.valid && status.marketSupportedByStandardFeed
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/20 bg-amber-500/10 text-amber-300")
            }>
              {status?.valid && status.marketSupportedByStandardFeed
                ? "Feed pronto para recolha"
                : isRefreshing
                  ? "A validar…"
                  : status?.valid && !status.marketSupportedByStandardFeed
                    ? "Mercado por confirmar"
                    : "Requer atenção"}
            </span>
          </div>

          {!status && isRefreshing && (
            <div className="mt-5 flex items-center gap-2 text-sm text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              A analisar os produtos e a preparar uma amostra do feed…
            </div>
          )}

          {status?.marketWarning && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-amber-200">Mercado e moeda ainda não confirmados</p>
                <p className="mt-1 text-xs leading-5 text-amber-100/80">{status.marketWarning}</p>
                <p className="mt-2 text-xs leading-5 text-amber-100/70">
                  Não alterei Angola para Estados Unidos nem converti os preços para USD: isso publicaria preços e mercado que podem não corresponder à oferta real da MD Recargas.
                </p>
              </div>
            </div>
          )}

          {status && status.errors.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] p-4">
              <p className="mb-2 text-sm font-semibold text-amber-200">
                Existem dados a corrigir ({status.errors.length} aviso(s) apresentado(s))
              </p>
              <ul className="list-inside list-disc space-y-1 text-xs leading-5 text-amber-100/80">
                {status.errors.map((error, index) => <li key={index}>{error}</li>)}
              </ul>
            </div>
          )}

          {status?.valid && (
            <p className="mt-4 text-sm leading-6 text-emerald-200/80">
              Existem {status.recordCount} registo(s) válidos no ficheiro. {status.errors.length > 0 ? "Os produtos com dados inválidos foram excluídos e os restantes continuam disponíveis." : "O URL mantém-se igual e o conteúdo é reconstruído a partir dos produtos activos sempre que o ficheiro é solicitado."}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5 sm:p-6">
          <h3 className="font-semibold">Configuração para o portal de comerciantes</h3>
          <div className="mt-4 grid gap-3 text-sm text-zinc-400 sm:grid-cols-2">
            <div className="rounded-xl bg-black/20 p-4">
              <p className="text-xs text-zinc-500">Método de entrega</p>
              <p className="mt-1 font-semibold text-zinc-200">Hosted URL (HTTPS)</p>
            </div>
            <div className="rounded-xl bg-black/20 p-4">
              <p className="text-xs text-zinc-500">Formato</p>
              <p className="mt-1 font-semibold text-zinc-200">JSONL.GZ · UTF-8</p>
            </div>
            <div className="rounded-xl bg-black/20 p-4">
              <p className="text-xs text-zinc-500">País da loja</p>
              <p className="mt-1 font-semibold text-zinc-200">Angola (AO)</p>
            </div>
            <div className="rounded-xl bg-black/20 p-4">
              <p className="text-xs text-zinc-500">Moeda</p>
              <p className="mt-1 font-semibold text-zinc-200">AOA (Kwanza)</p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-5 text-zinc-500">
            Depois de copiares o URL, escolhe Hosted URL no portal e confirma que Angola (AO) está disponível para a tua conta e configuração de comércio.
          </p>
        </section>
      </div>
    </main>
  );
}
