import { APP_LOGO, APP_TITLE, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_WHATSAPP } from "@/const";
import { Mail, Phone, MessageCircle, Facebook, Instagram, Twitter, Youtube, ArrowUpRight, CreditCard } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useState, type FormEvent } from "react";

export default function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const socialLinksQuery = trpc.socialLinks.getAll.useQuery();
  const socialLinksData = socialLinksQuery.data || [];
  const newsletterMutation = trpc.newsletter.subscribe.useMutation({
    onSuccess: () => setNewsletterEmail(""),
  });

  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || newsletterMutation.isPending) return;
    newsletterMutation.mutate({ email });
  };

  const socialIcons: Record<string, React.ReactNode> = {
    facebook: <Facebook className="h-4 w-4" />,
    instagram: <Instagram className="h-4 w-4" />,
    twitter: <Twitter className="h-4 w-4" />,
    youtube: <Youtube className="h-4 w-4" />,
    tiktok: <MessageCircle className="h-4 w-4" />,
  };

  const footerLinks = [
    { href: "/produtos", label: "Todas as Recargas" },
    { href: "/acompanhar-pedido", label: "Acompanhar Pedido" },
    { href: "/blog", label: "Novidades" },
    { href: "/suporte", label: "Central de Suporte" },
  ];

  return (
    <footer className="bg-[#151515] text-white">
      <div className="border-b border-white/10 bg-[#1d1d1d]">
        <div className="container grid gap-5 py-7 lg:grid-cols-[1.15fr_1fr_auto] lg:items-center">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#f5b721]">Receba as novidades</p>
            <p className="mt-1 text-sm text-white/65">Promoções e recargas em destaque, diretamente no seu e-mail.</p>
          </div>
          <div>
            <form onSubmit={handleNewsletterSubmit} className="flex overflow-hidden border border-white/20 bg-white/5" aria-label="Inscrição na newsletter">
              <input
                id="newsletter-email"
                name="email"
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder="Seu melhor e-mail"
                autoComplete="email"
                maxLength={320}
                required
                disabled={newsletterMutation.isPending}
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 disabled:opacity-60"
                aria-label="Seu melhor e-mail"
              />
              <button
                type="submit"
                disabled={newsletterMutation.isPending}
                className="shrink-0 bg-[#f5b721] px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-black transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-60"
              >
                {newsletterMutation.isPending ? "A enviar..." : "Quero receber"}
              </button>
            </form>
            {newsletterMutation.isSuccess && (
              <p role="status" aria-live="polite" className="mt-2 text-xs text-[#f5b721]">
                {newsletterMutation.data.alreadyActive
                  ? "Este e-mail já está inscrito."
                  : newsletterMutation.data.welcomeEmailSent
                    ? "Inscrição confirmada. Verifique o seu e-mail."
                    : "Inscrição registada. Poderá receber as novidades em breve."}
              </p>
            )}
            {newsletterMutation.isError && (
              <p role="alert" className="mt-2 text-xs text-[#ffb4aa]">
                Não foi possível concluir a inscrição. Tente novamente.
              </p>
            )}
          </div>
          <Link href="/produtos" className="inline-flex items-center gap-2 text-xs font-bold text-white/80 transition-colors hover:text-[#f5b721]">
            Ver produtos <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="container py-12 md:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.85fr_0.85fr_1fr]">
          <div>
            <img src={APP_LOGO} alt="MD Recargas" className="h-20 w-auto object-contain sm:h-[5.75rem]" loading="lazy" />
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/55">
              A sua plataforma de recargas de jogos em Angola. Compra simples, pagamento seguro e entrega sem demora.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {["Express", "PayPay", "Unitel", "IBAN"].map((method) => (
                <span key={method} className="inline-flex items-center gap-2 border border-white/20 px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/75 transition-colors hover:border-[#f5b721] hover:text-white">
                  <CreditCard className="h-4 w-4 text-[#f5b721]" /> {method}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.15em] text-white">Navegação</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/55">
              {footerLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-[#f5b721]">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.15em] text-white">Institucional</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/55">
              {[
                { href: "/sobre", label: "Sobre a MD Recargas" },
                { href: "/privacidade", label: "Política de Privacidade" },
                { href: "/termos", label: "Termos de Serviço" },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-[#f5b721]">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.15em] text-white">Fale connosco</h3>
            <ul className="mt-5 space-y-4 text-sm text-white/60">
              <li>
                <a href={`tel:${CONTACT_PHONE}`} className="flex items-start gap-3 transition-colors hover:text-[#f5b721]">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#f5b721]" />
                  <span>{CONTACT_PHONE}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-start gap-3 transition-colors hover:text-[#f5b721]">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#f5b721]" />
                  <span className="break-all">{CONTACT_EMAIL}</span>
                </a>
              </li>
              <li>
                <a href={`https://wa.me/${CONTACT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 transition-colors hover:text-[#f5b721]">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f5b721]" />
                  <span>Atendimento via WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-5 border-t border-white/10 pt-6 text-center">
          <div>
            <p className="text-[11px] text-white/55">© {new Date().getFullYear()} MD Recargas | Morásio Digital</p>
            <p className="mt-1 text-[10px] text-white/35">Todos os direitos reservados.</p>
          </div>
          {socialLinksData.length > 0 && (
            <div className="flex items-center justify-center gap-2">
              {socialLinksData.map((link: any) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/60 transition-all hover:border-[#f5b721] hover:bg-[#f5b721] hover:text-black"
                  title={link.platform.charAt(0).toUpperCase() + link.platform.slice(1)}
                >
                  {socialIcons[link.platform.toLowerCase()] || <MessageCircle className="h-4 w-4" />}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
