import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function Privacy() {
  useEffect(() => {
    setSEOTags({
      title: 'Política de Privacidade | Morásio Digital',
      description: 'Leia nossa política de privacidade para entender como protegemos seus dados pessoais e informações de pagamento.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'privacidade', 'política', 'dados'],
    });
  }, []);
  return (
    <div className="md-legacy-page min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="md-page-hero">
          <div className="container pb-10 pt-24 md:pb-14 md:pt-32">
            <p className="mb-4 text-[11px] font-black uppercase tracking-[.2em] text-[#f5b721]">A sua confiança importa</p>
            <h1 className="md-page-title">Política de<br /><span className="text-[#f5b721]">Privacidade.</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 md:text-lg">Como a MD Recargas trata os seus dados para tornar cada compra mais segura.</p>
          </div>
        </section>
        <div className="md-page-wrap w-full px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <article className="md-prose-card md-legal-content">
              <header className="mb-8 border-b border-black/10 pb-6">
                <p className="md-section-kicker">Dados e segurança</p>
                <h2 className="md-section-title">Política de Privacidade</h2>
              </header>
              <div className="space-y-6 text-foreground text-sm sm:space-y-8 sm:text-base">
              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">1. Introdução</h2>
                <p className="leading-relaxed">
                  A MD Recargas opera com o site https://recargas.morasio.online . 
                  Esta página informa você sobre nossas políticas de coleta, uso e divulgação de dados pessoais 
                  quando você usa nosso Site e as escolhas que você tem associadas a esses dados.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">2. Informações que Coletamos</h2>
                <p className="mb-3 leading-relaxed">Coletamos vários tipos de informações em conexão com os serviços que oferecemos, incluindo:</p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li><strong>Informações de Conta:</strong> Nome, email, telefone, endereço de entrega</li>
                  <li><strong>Informações de Jogo:</strong> ID do jogo, nickname, tipo de jogo</li>
                  <li><strong>Informações de Pedido:</strong> Histórico de compras, métodos de pagamento, comprovantes</li>
                  <li><strong>Informações Técnicas:</strong> Endereço IP, tipo de navegador, páginas visitadas</li>
                  <li><strong>Cookies:</strong> Usamos cookies para manter sua sessão e preferências</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">3. Como Usamos Suas Informações</h2>
                <p className="mb-3 leading-relaxed">Usamos as informações coletadas para:</p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Processar e entregar seus pedidos</li>
                  <li>Enviar notificações sobre o status de seus pedidos</li>
                  <li>Melhorar nossos serviços e experiência do usuário</li>
                  <li>Comunicar-nos com você sobre promoções e atualizações</li>
                  <li>Prevenir fraude e garantir a segurança do Site</li>
                  <li>Cumprir obrigações legais</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">4. Compartilhamento de Informações</h2>
                <p className="mb-3 leading-relaxed">
                  Não vendemos, alugamos ou compartilhamos suas informações pessoais com terceiros, exceto:
                </p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Com prestadores de serviço que nos ajudam a operar o Site</li>
                  <li>Quando exigido por lei ou para proteger nossos direitos</li>
                  <li>Com seu consentimento explícito</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">5. Segurança de Dados</h2>
                <p className="leading-relaxed">
                  Implementamos medidas de segurança apropriadas para proteger suas informações pessoais contra 
                  acesso não autorizado, alteração, divulgação ou destruição. No entanto, nenhum método de transmissão 
                  pela Internet é 100% seguro.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">6. Seus Direitos</h2>
                <p className="mb-3 leading-relaxed">Você tem o direito de:</p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Acessar suas informações pessoais</li>
                  <li>Corrigir informações imprecisas</li>
                  <li>Solicitar a exclusão de suas informações</li>
                  <li>Optar por não receber comunicações de marketing</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">7. Retenção de Dados</h2>
                <p className="leading-relaxed">
                  Retemos suas informações pessoais pelo tempo necessário para fornecer nossos serviços e cumprir 
                  nossas obrigações legais. Você pode solicitar a exclusão de seus dados a qualquer momento.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">8. Contato</h2>
                <p className="mb-3 leading-relaxed">
                  Se você tiver dúvidas sobre esta Política de Privacidade, entre em contato conosco em:
                </p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>E-mail: recargas@morasio.online</li>
                  <li>WhatsApp: +244 973 929 712</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">9. Alterações a Esta Política</h2>
                <p className="leading-relaxed">
                  Podemos atualizar esta Política de Privacidade de tempos em tempos. Notificaremos você sobre 
                  alterações significativas publicando a nova política em nosso Site.
                </p>
              </section>

              <section className="border-t pt-6 sm:pt-8">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Última atualização: {new Date().toLocaleDateString('pt-AO')}
                </p>
              </section>
              </div>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
