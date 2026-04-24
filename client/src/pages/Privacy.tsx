import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";

export default function Privacy() {
  useEffect(() => {
    setSEOTags({
      title: 'Política de Privacidade | Morásio Digital',
      description: 'Protegemos seus dados com segurança máxima.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'privacidade'],
    });
  }, []);

  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 40 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-white overflow-hidden">
      <Header />

      {/* BACKGROUND EFFECT */}
      <div className="absolute inset-0 -z-10">
        <div className="w-full h-full bg-[radial-gradient(circle_at_top,rgba(0,255,255,0.1),transparent_70%)]" />
      </div>

      <main className="flex-1 py-14 px-4">
        <div className="max-w-5xl mx-auto">

          {/* HEADER */}
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-12 text-center"
          >
            <h1 className="text-4xl sm:text-6xl font-extrabold mb-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(0,255,255,0.5)]">
              🔒 Política de Privacidade
            </h1>
            <p className="text-gray-400 max-w-2xl mx-auto text-lg">
              Seus dados estão protegidos com tecnologia de alto nível.
            </p>
          </motion.div>

          {/* CARD */}
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="relative bg-white/5 backdrop-blur-xl border border-cyan-500/10 shadow-[0_0_40px_rgba(0,255,255,0.08)] rounded-2xl p-6 sm:p-10 space-y-8"
          >
            {[
              {
                title: "1. Introdução",
                content: "Operamos através do site recargas.morasio.shop. Garantimos transparência total no uso dos seus dados."
              },
              {
                title: "2. Dados Coletados",
                list: [
                  "Nome, email e telefone",
                  "ID do jogo e nickname",
                  "Histórico de pedidos",
                  "Dados técnicos (IP, navegador)",
                  "Cookies"
                ]
              },
              {
                title: "3. Uso dos Dados",
                list: [
                  "Processamento de pedidos",
                  "Atualização de status",
                  "Melhoria da experiência",
                  "Promoções",
                  "Segurança e antifraude"
                ]
              },
              {
                title: "4. Compartilhamento",
                list: [
                  "Serviços parceiros",
                  "Obrigação legal",
                  "Consentimento do usuário"
                ]
              },
              {
                title: "5. Segurança",
                content: "Utilizamos práticas avançadas de proteção de dados, embora nenhum sistema seja 100% invulnerável."
              },
              {
                title: "6. Seus Direitos",
                list: [
                  "Acesso aos dados",
                  "Correção",
                  "Exclusão",
                  "Opt-out de marketing"
                ]
              },
              {
                title: "7. Retenção",
                content: "Mantemos dados apenas pelo tempo necessário."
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
                content: "A política pode ser atualizada a qualquer momento."
              }
            ].map((itemData, index) => (
              <motion.section
                key={index}
                variants={item}
                whileHover={{ scale: 1.02 }}
                className="relative border border-white/5 hover:border-cyan-400/40 transition rounded-xl p-5 bg-white/5 hover:bg-white/10"
              >
                {/* GLOW EFFECT */}
                <div className="absolute inset-0 rounded-xl opacity-0 hover:opacity-100 transition bg-gradient-to-r from-cyan-500/10 to-purple-500/10 blur-xl" />

                <h2 className="text-xl sm:text-2xl font-bold mb-3 text-cyan-400">
                  {itemData.title}
                </h2>

                {itemData.content && (
                  <p className="text-gray-300 leading-relaxed">
                    {itemData.content}
                  </p>
                )}

                {itemData.list && (
                  <ul className="space-y-2 text-gray-300">
                    {itemData.list.map((li, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="text-cyan-400">▶</span>
                        {li}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.section>
            ))}

            {/* FOOTER */}
            <motion.div
              variants={item}
              className="pt-6 border-t border-white/10 text-center text-sm text-gray-500"
            >
              Última atualização: {new Date().toLocaleDateString('pt-BR')}
            </motion.div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
