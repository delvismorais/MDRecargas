import { APP_TITLE, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_WHATSAPP } from "@/const";
import { Mail, Phone, MessageCircle, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export default function Footer() {
  const socialLinksQuery = trpc.socialLinks.getAll.useQuery();

  const socialData = socialLinksQuery.data || [];

  // transforma array em objeto utilizável
  const socialLinks = socialData.reduce((acc: any, item: any) => {
    acc[item.platform.toLowerCase()] = item.url;
    return acc;
  }, {});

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

          {/* LOGO + SOBRE */}
          <div>
            <img
              src="https://i.postimg.cc/br7rzzVH/MD-Recargas.png"
              alt="MD Recargas"
              className="h-12 w-auto object-contain mb-3"
            />

            <p className="text-sm text-muted-foreground">
              A melhor plataforma de recarga de jogos em Angola. Rápido, seguro e confiável.
            </p>
          </div>

          {/* LINKS */}
          <div>
            <h3 className="font-bold text-sm mb-4">Links Rápidos</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/">Início</Link></li>
              <li><Link href="/produtos">Produtos</Link></li>
              <li><Link href="/acompanhar">Acompanhar Pedido</Link></li>
              <li><Link href="/sobre">Sobre Nós</Link></li>
              <li><Link href="/blog">Blog</Link></li>
            </ul>
          </div>

          {/* LEGAL */}
          <div>
            <h3 className="font-bold text-sm mb-4">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacidade">Políticas de Privacidade</Link></li>
              <li><Link href="/termos">Termos de Serviços</Link></li>
              <li><Link href="/suporte">Suporte</Link></li>
            </ul>
          </div>

          {/* CONTACTO */}
          <div>
            <h3 className="font-bold text-sm mb-4">Contato</h3>

            <div className="space-y-3 text-sm text-muted-foreground">

              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <a href={`tel:${CONTACT_PHONE}`}>{CONTACT_PHONE}</a>
              </div>

              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </div>

              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4" />
                <a
                  href={`https://wa.me/${CONTACT_WHATSAPP}`}
                  target="_blank"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* REDES SOCIAIS */}
        <div className="mt-10 pt-6 border-t">

          <div className="flex justify-center gap-4 mb-6 flex-wrap">

            {Object.entries(socialIcons).map(([key, icon]) => {
              const url = socialLinks[key];

              if (!url) return null;

              return (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-xl bg-background/50 backdrop-blur border
                             hover:scale-110 transition-all shadow hover:shadow-primary/30"
                >
                  {icon}
                </a>
              );
            })}

          </div>

          <p className="text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} {APP_TITLE}. Todos os direitos reservados.
          </p>
        </div>

      </div>
    </footer>
  );
}
