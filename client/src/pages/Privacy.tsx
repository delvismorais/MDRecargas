import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function Privacy() {
  useEffect(() => {
    setSEOTags({
      title: 'Política de Privacidade | Morásio Digital',
      description: 'Leia nossa política de privacidade para entender como protegemos seus dados pessoais.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'privacidade'],
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/40">
      <Header />

      <main className="flex-1 py-12 px-4">
        <div className="max-w-5xl mx-auto">

          {/* HEADER */}
          <div className="mb-10 text-center">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-3 bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
              Política de Privacidade
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Transparência total sobre como protegemos seus dados e garantimos sua segurança.
            </p>
          </div>

          {/* CARD PRINCIPAL */}
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl p-6 sm:p-10 space-y-8">

            {/* BLOCO */}
            {[
              {
                title: "1. Introdução",
                content: `A MD Recargas opera através do site https://recargas.morasio.shop. 
                Esta página explica como coletamos, usamos e protegemos seus dados.`
              },
              {
                title: "2. Informações que Coletamos",
                list: [
                  "Nome, email e telefone",
                  "ID do jogo e nickname",
                  "Histórico de pedidos e pagamentos",
                  "Dados técnicos (IP, navegador)",
                  "Cookies e preferências"
                ]
              },
              {
                title: "3. Como Usamos Seus Dados",
                list: [
                  "Processar pedidos",
                  "Atualizar status",
                  "Melhorar experiência",
                  "Enviar promoções",
                  "Prevenir fraudes"
                ]
              },
              {
                title: "4. Compartilhamento",
                list: [
                  "Prestadores de serviço",
                  "Exigência legal",
                  "Com consentimento"
                ]
              },
              {
                title: "5. Segurança",
                content: `Aplicamos medidas de segurança modernas para proteger seus dados.
                Porém, nenhum sistema é 100% inviolável.`
              },
              {
                title: "6. Seus Direitos",
                list: [
                  "Acessar dados",
                  "Corrigir informações",
                  "Solicitar exclusão",
                  "Cancelar marketing"
                ]
              },
              {
                title: "7. Retenção",
                content: `Mantemos seus dados apenas pelo tempo necessário para operar nossos serviços.`
              },
              {
                title: "8. Contato",
                list: [
                  "morasiodigital@gmail.com",
                  "mdrecargas@morasio.shop",
                  "+244 973 929 712"
                ]
              },
              {
                title: "9. Alterações",
                content: `Podemos atualizar esta política periodicamente.`
              }
            ].map((item, index) => (
              <section key={index} className="border-b last:border-none pb-6">
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 text-primary">
                  {item.title}
                </h2>

                {item.content && (
                  <p className="text-muted-foreground leading-relaxed">
                    {item.content}
                  </p>
                )}

                {item.list && (
                  <ul className="space-y-2 text-muted-foreground">
                    {item.list.map((li, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-primary">✔</span>
                        {li}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* FOOTER */}
            <div className="pt-6 border-t text-center text-sm text-muted-foreground">
              Última atualização: {new Date().toLocaleDateString('pt-BR')}
            </div>

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
