import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Bot, ChevronDown, ChevronUp, Clock3, Mail, MessageSquare, Phone, Send, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_NAME, RECARGUINHA_PHRASES } from "@/lib/mascot";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion, AnimatePresence } from "framer-motion";

const FAQ_ITEMS = [
  ["Como acompanho o meu pedido?", "Acesse Acompanhar Pedido e informe o número recebido após a compra. Você verá o estado e o histórico do pedido."],
  ["Quais pagamentos são aceites?", "Pode escolher Express, PayPay AO, Unitel Money ou transferência bancária durante o checkout."],
  ["Quanto demora a entrega?", "Recargas digitais são processadas após a confirmação do pagamento. Produtos físicos seguem o prazo exibido no pedido."],
  ["Posso falar com uma pessoa?", "Sim. Use o WhatsApp ou envie a mensagem abaixo. A equipa responde assim que possível."],
];

function FAQItem({ item, index }: { item: string[]; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const answerId = `faq-answer-${index}`;
  return <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .05 }} className="border border-black/15 bg-[#fbfaf6]">
    <button type="button" aria-expanded={open} aria-controls={answerId} onClick={() => setOpen((current) => !current)} className="flex w-full items-center justify-between gap-4 p-5 text-left"><span className="font-display text-xl font-black uppercase leading-[.92] tracking-[-.025em]">{item[0]}</span>{open ? <ChevronUp className="h-5 w-5 shrink-0 text-[#ee3c2d]" /> : <ChevronDown className="h-5 w-5 shrink-0" />}</button>
    <AnimatePresence initial={false}>{open && <motion.div id={answerId} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><p className="border-t border-black/10 px-5 py-5 text-sm leading-7 text-black/62">{item[1]}</p></motion.div>}</AnimatePresence>
  </motion.div>;
}

export default function Support() {
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const contactMutation = trpc.support.sendMessage.useMutation();

  useEffect(() => { setSEOTags({ title: "Suporte | MD Recargas", description: "Apoio rápido para pagamentos, pedidos e recargas.", image: DEFAULT_SEO_CONFIG.image, url: window.location.href, type: "website" }); }, []);
  const openAssistant = () => window.dispatchEvent(new Event("md:open-assistant"));
  const handleSubmit = async (event: React.FormEvent) => { event.preventDefault(); if (!formData.name || !formData.email || !formData.message) return toast.error("Preencha nome, e-mail e mensagem."); try { await contactMutation.mutateAsync(formData); toast.success("Mensagem recebida. A nossa equipa responderá em breve."); setFormData({ name: "", email: "", phone: "", subject: "", message: "" }); } catch { toast.error("Não foi possível enviar a mensagem. Tente novamente."); } };

  return <div className="min-h-screen flex flex-col"><Header /><main className="flex-1">
    <section className="md-page-hero" style={{ backgroundImage: "url('/images/md-cta-delivery.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}><div className="container w-full py-12 sm:py-16"><motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl"><p className="mb-4 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]"><Sparkles className="h-4 w-4" /> Atendimento MD Recargas</p><h1 className="md-page-title">Ajuda rápida.<br /><span className="text-[#f5b721]">Jogo sem pausa.</span></h1><p className="mt-6 max-w-xl text-sm leading-7 text-white/74 sm:text-base">Tire dúvidas, acompanhe seu pedido ou fale com a equipa usando o canal que for melhor para você.</p></motion.div></div></section>
    <section className="md-page-wrap"><div className="container">
      <div className="grid gap-4 md:grid-cols-3">{[{ icon: MessageSquare, title: "WhatsApp", text: "Atendimento direto com a equipa", action: "Abrir conversa", href: "https://wa.me/244973929712?text=Olá,%20preciso%20de%20ajuda%20na%20MD%20Recargas" }, { icon: Mail, title: "E-mail", text: "Envie a sua solicitação por escrito", action: "recargas@morasio.shop", href: "mailto:recargas@morasio.shop" }, { icon: Clock3, title: "Acompanhar pedido", text: "Consulte o estado de uma compra", action: "Ver pedido", href: "/acompanhar-pedido" }].map(({ icon: Icon, title, text, action, href }, index) => <motion.a key={title} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }} className="group border border-black/15 bg-[#fbfaf6] p-6 shadow-[6px_6px_0_rgba(23,23,23,.08)] transition-transform hover:-translate-y-1"><span className="flex h-11 w-11 items-center justify-center bg-[#f5b721] text-black"><Icon className="h-5 w-5" /></span><h2 className="font-display mt-7 text-3xl font-black uppercase leading-[.86]">{title}</h2><p className="mt-3 text-sm leading-6 text-black/60">{text}</p><span className="mt-6 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.13em] group-hover:text-[#ee3c2d]">{action}<ArrowRight className="h-4 w-4" /></span></motion.a>)}</div>
      <div className="mt-14 grid gap-8 lg:grid-cols-[.82fr_1.18fr]">
        <aside className="md-cta-panel p-7 sm:p-9"><Bot className="h-8 w-8 text-[#f5b721]" /><p className="mt-7 text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Assistente inteligente</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.84] tracking-[-.04em]">Pergunte<br />à {RECARGUINHA_NAME}.</h2><p className="mt-5 max-w-sm text-sm leading-7 text-white/70">A Recarguinha consulta produtos, promoções, blog e informações atuais do site para orientar a sua compra.</p><RecarguinhaHint compact pose="support" message={RECARGUINHA_PHRASES.support} className="mt-5 border-white/15 bg-white/10 text-white [&_p]:text-white/70" /><Button onClick={openAssistant} className="md-gold-button mt-7 h-12 rounded-none text-[10px] font-black uppercase tracking-[.13em]">Falar com a Recarguinha <ArrowRight className="ml-2 h-4 w-4" /></Button><div className="mt-9 border-t border-white/15 pt-5 text-xs text-white/55"><ShieldCheck className="mr-2 inline h-4 w-4 text-[#f5b721]" />Para dados pessoais do pedido, tenha o número em mãos.</div></aside>
        <Card className="md-prose-card border-0 shadow-none"><CardContent className="p-6 sm:p-9"><p className="md-section-kicker">Mensagem para a equipa</p><h2 className="font-display mt-3 text-4xl font-black uppercase leading-[.88] tracking-[-.04em]">Conte o que precisa.</h2><form onSubmit={handleSubmit} className="mt-8 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Nome<Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="mt-2 h-11" placeholder="Seu nome" /></label><label className="text-sm font-semibold">E-mail<Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-2 h-11" placeholder="seu@email.com" /></label></div><label className="block text-sm font-semibold">Telefone (opcional)<Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="mt-2 h-11" placeholder="+244 ..." /></label><label className="block text-sm font-semibold">Assunto<Input value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} className="mt-2 h-11" placeholder="Sobre o que precisa de ajuda?" /></label><label className="block text-sm font-semibold">Mensagem<textarea value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} className="mt-2 min-h-32 w-full p-3 text-sm" placeholder="Descreva a sua dúvida..." /></label><Button type="submit" disabled={contactMutation.isPending} className="md-dark-button h-12 w-full rounded-none text-[10px] font-black uppercase tracking-[.13em]"><Send className="mr-2 h-4 w-4" />{contactMutation.isPending ? "A enviar..." : "Enviar mensagem"}</Button></form></CardContent></Card>
      </div>
      <section className="mt-16 border-t border-black/15 pt-12"><div className="mb-8 text-center"><p className="md-section-kicker">Respostas diretas</p><h2 className="font-display mt-3 text-5xl font-black uppercase leading-[.86] tracking-[-.04em]">Perguntas frequentes</h2></div><div className="mx-auto max-w-4xl space-y-3">{FAQ_ITEMS.map((item, index) => <FAQItem key={item[0]} item={item} index={index} />)}</div></section>
    </div></section>
  </main><Footer /></div>;
}
