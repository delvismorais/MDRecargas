import { APP_TITLE, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_WHATSAPP } from "@/const";
import { Mail, Phone, MessageCircle, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export default function Footer() {
  const socialLinksQuery = trpc.socialLinks.getAll.useQuery();
  const socialLinksData = socialLinksQuery.data || [];

  const socialIcons: Record<string, React.ReactNode> = {
    facebook: <Facebook className="h-5 w-5" />,
    instagram: <Instagram className="h-5 w-5" />,
    twitter: <Twitter className="h-5 w-5" />,
    youtube: <Youtube className="h-5 w-5" />,
    tiktok: <MessageCircle className="h-5 w-5" />,
  };

  return (
    <footer className="border-t border-border/60 bg-muted/30">
      <div className="container py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* About */}
          <div className="col-span-2 md:col-span-1">
            <div className="mb-4">
              <img
                src="https://i.postimg.cc/br7rzzVH/MD-Recargas.png"
                alt="MD Recargas Logo"
                className="h-12 w-auto object-contain"
                loading="lazy"
              />
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A melhor plataforma de recarga de jogos em Angola. Rápido, seguro e confiável.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-bold text-sm mb-4 text-foreground">Links Rápidos</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/", label: "Início" },
                { href: "/produtos", label: "Produtos" },
                { href: "/acompanhar-pedido", label: "Acompanhar Pedido" },
                { href: "/sobre", label: "Sobre Nós" },
                { href: "/blog", label: "Blog" },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200 hover:translate-x-0.5 inline-block"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-bold text-sm mb-4 text-foreground">Legal</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/privacidade", label: "Política de Privacidade" },
                { href: "/termos", label: "Termos de Serviço" },
                { href: "/suporte", label: "Suporte" },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200 hover:translate-x-0.5 inline-block"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-sm mb-4 text-foreground">Contato</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="flex items-center gap-2.5 text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="p-1.5 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                  </div>
                  {CONTACT_PHONE}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="flex items-center gap-2.5 text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="p-1.5 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Mail className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="truncate max-w-[140px]">{CONTACT_EMAIL}</span>
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${CONTACT_WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="p-1.5 rounded-md bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <MessageCircle className="h-3.5 w-3.5 text-primary" />
                  </div>
                  WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Social Media + Copyright */}
        <div className="mt-10 pt-8 border-t border-border/60">
          {socialLinksData.length > 0 && (
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              {socialLinksData.map((link: any) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-card border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 hover:-translate-y-0.5 transition-all duration-200"
                  title={link.platform.charAt(0).toUpperCase() + link.platform.slice(1)}
                >
                  {socialIcons[link.platform.toLowerCase()] || <MessageCircle className="h-5 w-5" />}
                </a>
              ))}
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} {APP_TITLE}. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
