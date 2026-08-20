import { Button } from "@/components/ui/button";
import { ArrowLeft, Home, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { RECARGUINHA_POSES } from "@/lib/mascot";

export default function NotFound() {
  const [, setLocation] = useLocation();

  const handleGoHome = () => setLocation("/");
  const openAssistant = () => window.dispatchEvent(new Event("md:open-assistant"));

  return (
    <div className="min-h-screen w-full bg-[#f8f6f0] text-[#171717]">
      <main className="container flex min-h-[calc(100vh-5rem)] items-center justify-center py-14 sm:py-20">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="md-float md-mascot-interactive h-56 w-48 sm:h-72 sm:w-60">
            <img src={RECARGUINHA_POSES.error404} alt="Recarguinha a indicar que a página não foi encontrada" className="h-full w-full object-contain" loading="eager" />
          </div>
          <p className="md-section-kicker mt-5">Erro 404</p>
          <h1 className="font-display mt-3 text-5xl font-black uppercase leading-[.82] tracking-[-.055em] text-[#ee3c2d] sm:text-7xl">Página não<br />encontrada.</h1>
          <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-black/60 sm:text-base">O conteúdo que você tentou acessar não existe ou foi removido. Confira o endereço e tente novamente.</p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Button onClick={openAssistant} variant="ghost" className="h-12 rounded-none px-5 text-[10px] font-black uppercase tracking-[.12em] text-[#171717] hover:bg-transparent hover:text-[#ee3c2d]"><MessageCircle className="mr-2 h-4 w-4" /> Falar com o suporte</Button>
            <Button onClick={handleGoHome} className="md-gold-button h-12 rounded-none px-6 text-[10px] font-black uppercase tracking-[.12em]"><Home className="mr-2 h-4 w-4" /> Voltar ao início</Button>
          </div>
          <button type="button" onClick={() => window.history.back()} className="mt-5 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.12em] text-black/45 transition-colors hover:text-[#ee3c2d]"><ArrowLeft className="h-3.5 w-3.5" /> Voltar à página anterior</button>
        </motion.section>
      </main>
    </div>
  );
}
