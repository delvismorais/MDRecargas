import { trpc } from "@/lib/trpc";
import { APP_TITLE } from "@/const";
import { Link } from "wouter";

import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaYoutube,
  FaTiktok,
  FaDiscord,
  FaWhatsapp,
} from "react-icons/fa";

export default function Footer() {
  const { data } = trpc.socialLinks.getAll.useQuery();

  const links = (data || []).reduce((acc: any, item: any) => {
    acc[item.platform.toLowerCase()] = item.url;
    return acc;
  }, {});

  const icons: Record<string, { icon: any; color: string }> = {
    facebook: { icon: <FaFacebookF />, color: "#1877F2" },
    instagram: { icon: <FaInstagram />, color: "#E4405F" },
    twitter: { icon: <FaTwitter />, color: "#1DA1F2" },
    youtube: { icon: <FaYoutube />, color: "#FF0000" },
    tiktok: { icon: <FaTiktok />, color: "#000000" },
    discord: { icon: <FaDiscord />, color: "#5865F2" },
    whatsapp: { icon: <FaWhatsapp />, color: "#25D366" },
  };

  return (
    <footer className="border-t bg-muted/50">
      <div className="container py-12">

        {/* LOGO */}
        <div className="mb-6">
          <img
            src="https://i.postimg.cc/br7rzzVH/MD-Recargas.png"
            className="h-12"
          />
        </div>

        {/* SOCIAL ICONS */}
        <div className="flex gap-4 flex-wrap justify-center mb-8">

          {Object.entries(icons).map(([key, value]) => {
            const url = links[key];
            if (!url) return null;

            return (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white/70 backdrop-blur
                           shadow hover:scale-110 transition"
                style={{
                  color: value.color,
                }}
              >
                <span className="text-2xl">
                  {value.icon}
                </span>
              </a>
            );
          })}

        </div>

        {/* LINKS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">

          <div>
            <h3 className="font-bold mb-2">Links</h3>
            <div className="space-y-2">
              <Link href="/">Início</Link>
              <Link href="/produtos">Produtos</Link>
              <Link href="/acompanhar">Acompanhar Pedido</Link>
              <Link href="/sobre">Sobre Nós</Link>
              <Link href="/blog">Nosso Blogue</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-2">Legal</h3>
            <div className="space-y-2">
              <Link href="/privacidade">Políticas de Privacidade</Link>
              <Link href="/termos">Termos de Serviço</Link>
              <Link href="/suporte">Suporte</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-2">Contato</h3>
            <div className="space-y-2">
              <p>Suporte 24/7</p>
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-2">Redes</h3>
            <p className="text-muted-foreground">
              Conecte-se connosco nas redes sociais.
            </p>
          </div>

        </div>

        {/* BOTTOM */}
        <div className="mt-10 pt-6 border-t text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {APP_TITLE}
        </div>

      </div>
    </footer>
  );
}
