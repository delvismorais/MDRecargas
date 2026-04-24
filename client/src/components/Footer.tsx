import { APP_TITLE, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_WHATSAPP } from "@/const";
import { Mail, Phone, MessageCircle, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export default function Footer() {
  const socialLinksQuery = trpc.settings.getSocialLinks.useQuery();
  const socialLinks = (socialLinksQuery.data || {}) as Record<string, string | undefined>;

  const socialIcons: Record<string, React.ReactNode> = {
    facebook: <Facebook className="h-5 w-5" />,
    instagram: <Instagram className="h-5 w-5" />,
    twitter: <Twitter className="h-5 w-5" />,
    youtube: <Youtube className="h-5 w-5" />,
  };

  return (
    <footer className="border-t bg-muted/50">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* About */}
          <div>
            <div className="mb-4 flex items-center">
  <img
    src="https://i.postimg.cc/br7rzzVH/MD-Recargas.png"
    alt="MD Recargas Logo"
    className="h-10 sm:h-12 md:h-14 w-auto object-contain"
    loading="lazy"
  />
</div>
            <p className="text-sm text-muted-foreground">
              A melhor plataforma de recarga de jogos em Angola. Rápido, seguro e confiável.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-bold text-sm mb-4">Links Rápidos</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
                  Início
                </Link>
              </li>
              <li>
                <Link href="/produtos" className="text-muted-foreground hover:text-foreground transition-colors">
                  Produtos
                </Link>
              </li>
              <li>
                <Link href="/acompanhar" className="text-muted-foreground hover:text-foreground transition-colors">
                  Acompanhar Pedido
                </Link>
              </li>
              <li>
                <Link href="/sobre" className="text-muted-foreground hover:text-foreground transition-colors">
                  Sobre Nós
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-muted-foreground hover:text-foreground transition-colors">
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-bold text-sm mb-4">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/privacidade" className="text-muted-foreground hover:text-foreground transition-colors">
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <Link href="/termos" className="text-muted-foreground hover:text-foreground transition-colors">
                  Termos de Serviço
                </Link>
              </li>
              <li>
                <Link href="/suporte" className="text-muted-foreground hover:text-foreground transition-colors">
                  Suporte
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-sm mb-4">Contato</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" />
                <a href={`tel:${CONTACT_PHONE}`} className="hover:text-foreground transition-colors">
                  {CONTACT_PHONE}
                </a>
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-4 w-4" />
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground transition-colors">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <MessageCircle className="h-4 w-4" />
                <a
                  href={`https://wa.me/${CONTACT_WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Social Media */}
        <div className="mt-8 pt-8 border-t">
          <div className="flex flex-wrap justify-center gap-4 md:gap-6 mb-8">
            {socialLinks.facebook && (
              <a
               href={socialLinks.facebook}
               target="_blank"
               rel="noopener noreferrer"
               className="p-3 rounded-xl bg-background/50 backdrop-blur-md border border-border 
               text-muted-foreground hover:text-primary hover:scale-110 
               transition-all duration-300 shadow-md hover:shadow-primary/30"
               title="Facebook"
            >
               {socialIcons.facebook}
              </a>
            )}
            {socialLinks.instagram && (
              <a
  href={socialLinks.instagram}
  target="_blank"
  rel="noopener noreferrer"
  className="p-3 rounded-xl bg-background/50 backdrop-blur-md border border-border 
             text-muted-foreground hover:text-primary hover:scale-110 
             transition-all duration-300 shadow-md hover:shadow-primary/30"
  title="Instagram"
>
  {socialIcons.instagram}
</a>
            )}
            {socialLinks["twitter"] && (
              <a
  href={socialLinks.twitter}
  target="_blank"
  rel="noopener noreferrer"
  className="p-3 rounded-xl bg-background/50 backdrop-blur-md border border-border 
             text-muted-foreground hover:text-primary hover:scale-110 
             transition-all duration-300 shadow-md hover:shadow-primary/30"
  title="Twitter"
>
  {socialIcons.twitter}
</a>
            )}
            {socialLinks["youtube"] && (
              <a
  href={socialLinks.youtube}
  target="_blank"
  rel="noopener noreferrer"
  className="p-3 rounded-xl bg-background/50 backdrop-blur-md border border-border 
             text-muted-foreground hover:text-primary hover:scale-110 
             transition-all duration-300 shadow-md hover:shadow-primary/30"
  title="YouTube"
>
  {socialIcons.youtube}
</a>
            )}
          </div>
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} {APP_TITLE}. Todos os direitos reservados.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
