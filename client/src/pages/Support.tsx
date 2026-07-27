import { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Phone, Mail, Clock, Send, Bot, ChevronDown, ChevronUp, Zap, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion, AnimatePresence } from "framer-motion";

const FAQ_ITEMS = [
  {
    question: "Como faço para rastrear o meu pedido?",
    answer: "Pode rastrear o seu pedido na página \"Acompanhar Pedido\". Basta inserir o número do pedido (ex: MD12345) para ver o estado e histórico de notificações em tempo real.",
  },
  {
    question: "Quais são os métodos de pagamento aceites?",
    answer: "Aceitamos Express (973 929 712), PayPay AO (930 441 438), Unitel Money (973 929 712), IBAN Banco BAI e IBAN Banco BFA. Escolha o método que preferir no checkout.",
  },
  {
    question: "Quanto tempo leva para receber o meu pedido?",
    answer: "Recargas digitais são processadas em até 1 hora após confirmação do pagamento. Produtos físicos levam 2-5 dias úteis. Receberá notificações sobre o estado do pedido.",
  },
  {
    question: "Como criar uma conta?",
    answer: "Clique em \"Entrar\" no topo da página e selecione \"Criar Conta\". Preencha os seus dados e pronto! Com conta, acumula pontos de fidelidade e tem acesso ao programa de afiliados.",
  },
  {
    question: "Posso cancelar ou modificar o meu pedido?",
    answer: "Sim! Entre em contacto via WhatsApp ou email o mais rápido possível. Se o pedido ainda não foi processado, podemos cancelar ou modificar.",
  },
  {
    question: "Como funciona o sistema de pontos?",
    answer: "Ganha 1 ponto por cada 100 Kz gastos. Os pontos acumulam automaticamente após cada compra confirmada e podem ser usados como desconto em compras futuras.",
  },
  {
    question: "O que é o programa de afiliados?",
    answer: "Qualquer utilizador registado pode tornar-se afiliado. Partilhe o seu código de afiliado e ganhe comissão por cada venda gerada. Acesse o painel de afiliado no seu perfil.",
  },
];

function FAQItem({ question, answer, index }: { question: string; answer: string; index: number }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className="overflow-hidden">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full text-left p-5 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
        >
          <span className="font-semibold text-foreground">{question}</span>
          <div className="shrink-0 text-muted-foreground">
            {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </div>
        </button>
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-5 pb-5 text-muted-foreground text-sm leading-relaxed border-t pt-4">
                {answer}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

// Mini chat component integrado na página de suporte
function InlineChatWidget() {
  const [messages, setMessages] = useState<Array<{ type: "user" | "assistant"; content: string; id: string }>>([
    { id: "1", type: "assistant", content: "Olá! 👋 Sou o MD, assistente virtual. Como posso ajudar?" },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatMutation = trpc.chat.sendMessage.useMutation();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const msg = text || input;
    if (!msg.trim() || isLoading) return;
    setInput("");
    setMessages(prev => [...prev, { id: Date.now().toString(), type: "user", content: msg }]);
    setIsLoading(true);
    try {
      const history = messages.slice(-4).map(m => ({ role: m.type === "user" ? "user" : "assistant" as any, content: m.content }));
      const response = await chatMutation.mutateAsync({ message: msg, history });
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: typeof response.reply === "string" ? response.reply : "Não consegui processar. Tente via WhatsApp.",
      }]);
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), type: "assistant", content: "Erro ao processar. Contacte-nos via WhatsApp: +244 973 929 712" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const QUICK = ["Estado do meu pedido", "Métodos de pagamento", "Como fazer recarga?"];

  return (
    <Card className="flex flex-col h-[420px] overflow-hidden">
      <CardHeader className="bg-primary text-primary-foreground py-3 px-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold">Assistente MD</CardTitle>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span className="text-[10px] opacity-80">Online</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-3 space-y-2 bg-muted/10">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-relaxed ${
              msg.type === "user"
                ? "bg-primary text-primary-foreground rounded-tr-sm"
                : "bg-card border border-border text-foreground rounded-tl-sm"
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {messages.length === 1 && !isLoading && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {QUICK.map(q => (
              <button key={q} onClick={() => handleSend(q)} className="text-xs px-2.5 py-1 rounded-full border border-primary/30 bg-primary/5 hover:bg-primary/15 text-primary transition-colors">
                {q}
              </button>
            ))}
          </div>
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-card border border-border px-3 py-2 rounded-xl rounded-tl-sm">
              <div className="flex gap-1">
                {[0, 150, 300].map(delay => (
                  <div key={delay} className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </CardContent>
      <div className="border-t p-2 bg-card shrink-0">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyPress={e => e.key === "Enter" && handleSend()}
            placeholder="Escreva aqui..."
            disabled={isLoading}
            className="text-sm rounded-xl"
          />
          <Button onClick={() => handleSend()} disabled={isLoading || !input.trim()} size="icon" className="rounded-xl shrink-0">
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function Support() {
  useEffect(() => {
    setSEOTags({
      title: 'Suporte | Morásio Digital',
      description: 'Entre em contacto com a nossa equipa de suporte. Estamos aqui para ajudar com as suas dúvidas e problemas.',
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), 'suporte', 'ajuda', 'contato'],
    });
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const contactMutation = trpc.support.sendMessage.useMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error("Por favor, preencha todos os campos obrigatórios");
      return;
    }
    setIsLoading(true);
    try {
      await contactMutation.mutateAsync(formData);
      toast.success("Mensagem enviada com sucesso! Entraremos em contacto em breve.");
      setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (error) {
      toast.error("Erro ao enviar mensagem. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 w-full">
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-12 md:py-16">
          <div className="container">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <h1 className="text-3xl md:text-4xl font-bold mb-3">Central de Suporte</h1>
              <p className="text-lg opacity-90">Estamos aqui para ajudar! Escolha a forma de contacto que preferir.</p>
            </motion.div>
          </div>
        </section>

        {/* Contact Methods */}
        <section className="py-10 md:py-14">
          <div className="container">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
              {[
                {
                  icon: <Phone className="h-6 w-6 text-green-600" />,
                  bg: "bg-green-500/10",
                  title: "WhatsApp",
                  desc: "Chat rápido e direto com a nossa equipa",
                  link: "https://wa.me/244973929712?text=Olá,%20gostaria%20de%20ajuda",
                  linkText: "+244 973 929 712",
                  linkClass: "text-green-600 hover:text-green-700",
                },
                {
                  icon: <Mail className="h-6 w-6 text-primary" />,
                  bg: "bg-primary/10",
                  title: "Email",
                  desc: "Envie a sua dúvida por email",
                  link: "mailto:morasiodigital@gmail.com",
                  linkText: "morasiodigital@gmail.com",
                  linkClass: "text-primary hover:text-primary/80",
                },
                {
                  icon: <Clock className="h-6 w-6 text-orange-600" />,
                  bg: "bg-orange-500/10",
                  title: "Horário",
                  desc: "Segunda a Sexta",
                  link: null,
                  linkText: "08:00 - 18:00",
                  linkClass: "text-lg font-semibold text-foreground",
                },
              ].map((item, i) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className="p-6 h-full hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-4 mb-3">
                      <div className={`${item.bg} p-3 rounded-full`}>{item.icon}</div>
                      <h3 className="text-xl font-bold">{item.title}</h3>
                    </div>
                    <p className="text-muted-foreground mb-3 text-sm">{item.desc}</p>
                    {item.link ? (
                      <a href={item.link} target="_blank" rel="noopener noreferrer" className={`${item.linkClass} font-semibold transition-colors flex items-center gap-1 text-sm`}>
                        {item.linkText} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className={item.linkClass}>{item.linkText}</span>
                    )}
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Chat + Form side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              {/* Inline Chat */}
              <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Bot className="h-6 w-6 text-primary" />
                  Assistente Virtual
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-normal flex items-center gap-1">
                    <Zap className="h-3 w-3" /> IA
                  </span>
                </h2>
                <p className="text-muted-foreground text-sm mb-4">Obtenha respostas instantâneas com o nosso assistente com inteligência artificial.</p>
                <InlineChatWidget />
              </motion.div>

              {/* Contact Form */}
              <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <MessageSquare className="h-6 w-6 text-primary" />
                  Envie uma Mensagem
                </h2>
                <p className="text-muted-foreground text-sm mb-4">Para questões mais detalhadas, envie uma mensagem e responderemos em breve.</p>
                <Card>
                  <CardContent className="pt-6">
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-1">Nome *</label>
                          <Input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="O seu nome" required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Email *</label>
                          <Input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="seu@email.com" required />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Telefone</label>
                        <Input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+244 923 929 712" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Assunto</label>
                        <Input type="text" name="subject" value={formData.subject} onChange={handleChange} placeholder="Assunto da mensagem" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Mensagem *</label>
                        <textarea
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          placeholder="Descreva o seu problema ou dúvida..."
                          rows={5}
                          className="w-full px-3 py-2 border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary resize-none text-sm"
                          required
                        />
                      </div>
                      <Button type="submit" disabled={isLoading} className="w-full gap-2">
                        <Send className="h-4 w-4" />
                        {isLoading ? "A enviar..." : "Enviar Mensagem"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-10 md:py-14 bg-muted/30">
          <div className="container">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl font-bold mb-8 text-center"
            >
              Perguntas Frequentes
            </motion.h2>
            <div className="max-w-3xl mx-auto space-y-3">
              {FAQ_ITEMS.map((item, index) => (
                <FAQItem key={index} {...item} index={index} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
