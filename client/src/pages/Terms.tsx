import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function Terms() {
  useEffect(() => {
    setSEOTags({
      title: 'Termos de Serviço | Morásio Digital',
      description: 'Leia nossos termos de serviço para entender os direitos e responsabilidades ao usar a plataforma Morásio Digital.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'termos', 'serviço', 'condições'],
    });
  }, []);
  return (
    <div className="md-legacy-page min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="md-page-hero">
          <div className="container pb-10 pt-24 md:pb-14 md:pt-32">
            <p className="mb-4 text-[11px] font-black uppercase tracking-[.2em] text-[#f5b721]">Transparência MD Recargas</p>
            <h1 className="md-page-title">Termos de<br /><span className="text-[#f5b721]">Serviço.</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 md:text-lg">As condições que mantêm cada recarga simples, segura e clara.</p>
          </div>
        </section>
        <div className="md-page-wrap w-full px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <article className="md-prose-card md-legal-content">
              <header className="mb-8 border-b border-black/10 pb-6">
                <p className="md-section-kicker">Leitura importante</p>
                <h2 className="md-section-title">Termos de Serviço</h2>
              </header>
              <div className="space-y-6 text-foreground text-sm sm:space-y-8 sm:text-base">
              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">1. Aceitação dos Termos</h2>
                <p className="leading-relaxed">
                  Ao acessar e usar o site da MD Recargas ( https://recargas.morasio.online ), você concorda em estar
                  vinculado por estes Termos de Serviço. Se você não concorda com qualquer parte destes termos,
                  não use nosso Site.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">2. Descrição do Serviço</h2>
                <p className="leading-relaxed">
                  A MD Recargas fornece uma plataforma para compra e recarga de saldo em jogos eletrônicos. 
                  Nossos serviços incluem a venda de diamantes, moedas e outros itens de jogos populares como 
                  Free Fire, Delta Force, Black Clover e outros.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">3. Conta de Usuário</h2>
                <p className="mb-3 leading-relaxed">Para usar certos recursos do Site, você pode ser solicitado a criar uma conta. Você concorda em:</p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Fornecer informações precisas e completas durante o registro</li>
                  <li>Manter a confidencialidade de sua senha</li>
                  <li>Ser responsável por todas as atividades que ocorrem em sua conta</li>
                  <li>Notificar-nos imediatamente de qualquer uso não autorizado de sua conta</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">4. Compras e Pagamentos</h2>
                <p className="mb-3 leading-relaxed">
                  Ao fazer uma compra em nosso Site, você concorda em pagar o preço indicado usando um dos 
                  métodos de pagamento disponíveis (Express, PayPay AO, Unitel Money, IBAN, Presencial).
                </p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Todos os preços estão em Kwanzas (Kz)</li>
                  <li>Os preços podem mudar sem aviso prévio</li>
                  <li>Você é responsável por qualquer imposto aplicável</li>
                  <li>As compras são finais e não reembolsáveis, exceto em caso de erro nosso</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">5. Entrega de Produtos</h2>
                <p className="mb-3 leading-relaxed">
                  Nos esforçamos para entregar os produtos digitais o mais rápido possível após a confirmação 
                  do pagamento. No entanto:
                </p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Não garantimos entrega instantânea</li>
                  <li>Atrasos podem ocorrer devido a fatores fora de nosso controle</li>
                  <li>Você será notificado sobre o status de seu pedido via email, sms e WhatsApp</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">6. Responsabilidade do Usuário</h2>
                <p className="mb-3 leading-relaxed">Você concorda em usar o Site apenas para fins legais e de forma que não infrinja os direitos de terceiros. 
                Especificamente, você concorda em não:</p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>Usar contas de terceiros sem autorização</li>
                  <li>Cometer fraude ou enganar nosso sistema de pagamento</li>
                  <li>Violar qualquer lei ou regulamento aplicável</li>
                  <li>Interferir com a operação do Site</li>
                  <li>Coletar dados pessoais de outros usuários</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">7. Limitação de Responsabilidade</h2>
                <p className="leading-relaxed">
                  A Morásio Digital não é responsável por danos indiretos, incidentais, especiais ou consequentes 
                  resultantes do uso ou incapacidade de usar o Site ou os serviços, mesmo que tenhamos sido 
                  informados da possibilidade de tais danos.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">8. Propriedade Intelectual</h2>
                <p className="leading-relaxed">
                  Todo o conteúdo do Site, incluindo textos, gráficos, logos e imagens, é propriedade da 
                  MD Recargas ou de seus fornecedores de conteúdo e é protegido por leis de direitos autorais.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">9. Suspensão de Conta</h2>
                <p className="leading-relaxed">
                  Reservamos o direito de suspender ou encerrar sua conta se você violar estes Termos de Serviço 
                  ou se detectarmos atividades fraudulentas ou suspeitas.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">10. Modificações dos Termos</h2>
                <p className="leading-relaxed">
                  Podemos modificar estes Termos de Serviço a qualquer momento. As alterações entrarão em vigor 
                  quando publicadas no Site. Seu uso continuado do Site após as alterações constitui sua aceitação 
                  dos novos termos.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">11. Lei Aplicável</h2>
                <p className="leading-relaxed">
                  Estes Termos de Serviço são regidos pelas leis de Angola e você concorda em se submeter à 
                  jurisdição exclusiva dos tribunais de Angola.
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">12. Contato</h2>
                <p className="mb-3 leading-relaxed">
                  Se você tiver dúvidas sobre estes Termos de Serviço, entre em contato conosco em:
                </p>
                <ul className="space-y-2 ml-4 sm:ml-6">
                  <li>E-mail: recargas@morasio.online</li>
                  <li>WhatsApp: +244 973 929 712</li>
                </ul>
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
