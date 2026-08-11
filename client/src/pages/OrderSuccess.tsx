import { useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Home, MessageCircle, Package, Clock, Headphones } from "lucide-react";
import { getWhatsAppLink } from "@/const";
import { motion } from "framer-motion";

const STEPS = [
  { icon: Package, title: "Pedido recebido", desc: "Seu pedido foi registrado e já está em processamento." },
  { icon: Clock, title: "Acompanhe o pedido", desc: "Consulte o status e os detalhes sempre que precisar." },
  { icon: Headphones, title: "Suporte disponível", desc: "Fale conosco se precisar de alguma ajuda." },
];

export default function OrderSuccess() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const orderNumber = searchParams.get("orderNumber");
  const customerName = searchParams.get("customerName");
  const msg = searchParams.get("msg");

  useEffect(() => { if (!orderNumber) setLocation("/"); }, [orderNumber, setLocation]);
  if (!orderNumber) return null;

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main className="md-paper md-card-grid py-12 md:py-18">
        <div className="container max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#171717] text-[#f5b721] shadow-[7px_8px_0_rgba(238,60,45,.8)]"><CheckCircle2 className="h-10 w-10" /></span>
            <p className="md-section-kicker mt-8">Compra confirmada</p>
            <h1 className="font-display mt-3 text-6xl font-black uppercase leading-[.78] tracking-[-.055em] sm:text-7xl">Tudo certo{customerName ? <><br /><span className="text-[#ee3c2d]">{customerName.split(" ")[0]}.</span></> : "."}</h1>
            <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-black/60">Obrigado por escolher a MD Recargas. Guarde o número abaixo para acompanhar a entrega.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="mt-10">
            <Card className="rounded-none border-[#171717] bg-[#171717] text-white shadow-none"><CardContent className="p-6 text-center sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Número do pedido</p><p className="mt-3 font-mono text-3xl font-black tracking-[.12em] text-white sm:text-4xl">{orderNumber}</p><p className="mt-3 text-xs text-white/50">Use este código sempre que quiser consultar o pedido.</p></CardContent></Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }} className="mt-5 grid gap-3 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, desc }) => <Card key={title} className="rounded-none border-black/15 bg-[#fbfaf6] shadow-none"><CardContent className="p-5"><Icon className="h-5 w-5 text-[#ee3c2d]" /><h2 className="mt-4 text-sm font-black uppercase tracking-[.06em]">{title}</h2><p className="mt-2 text-xs leading-5 text-black/55">{desc}</p></CardContent></Card>)}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .35 }} className="mt-7 grid gap-3 sm:grid-cols-2">
            {msg && <Button onClick={() => { window.location.href = getWhatsAppLink(decodeURIComponent(msg)); }} className="h-14 rounded-none bg-[#24824d] text-[10px] font-black uppercase tracking-[.12em] text-white hover:bg-[#171717]"><MessageCircle className="mr-2 h-4 w-4" /> Continuar no WhatsApp</Button>}
            <Button onClick={() => setLocation(`/pedido/${orderNumber}`)} className="md-gold-button h-14 rounded-none text-[10px] font-black uppercase tracking-[.12em]">Acompanhar pedido <ArrowRight className="ml-2 h-4 w-4" /></Button>
            <Button onClick={() => setLocation("/")} variant="outline" className="h-14 rounded-none border-black/25 text-[10px] font-black uppercase tracking-[.12em] hover:bg-[#171717] hover:text-white"><Home className="mr-2 h-4 w-4" /> Voltar ao início</Button>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
