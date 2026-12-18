import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronDown, MessageCircle, Send, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import { RECARGUINHA_AVATAR_URL, RECARGUINHA_NAME, RECARGUINHA_PHRASES } from "@/lib/mascot";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { Streamdown } from "streamdown";

type ChatMessage = { id: string; type: "user" | "assistant"; content: string; timestamp: number };
type AssistantSource = "ai" | "greeting" | "catalog" | "blog" | "banners" | "payments" | "tracking" | "delivery" | "support" | "account" | "points" | "affiliate" | "policy" | "guide" | "generic";

const QUICK_PROMPTS = ["Quais recargas têm disponíveis?", "Quais promoções estão ativas?", "Como faço o pagamento?", "Quero acompanhar um pedido"];
const WELCOME: ChatMessage = { id: "welcome", type: "assistant", content: `Olá! Eu sou a **${RECARGUINHA_NAME}**. ${RECARGUINHA_PHRASES.welcome} Posso consultar produtos, promoções, artigos, pagamentos e pedidos. O que procuras?`, timestamp: Date.now() };

function renderText(content: string) {
  return content.split(/(\*\*.*?\*\*)/g).map((part, index) => part.startsWith("**") && part.endsWith("**") ? <strong key={index} className="font-extrabold">{part.slice(2, -2)}</strong> : part);
}

export default function AIChatAssistant() {
  const [location] = useLocation();
  const isHome = location === "/";
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [inputValue, setInputValue] = useState("");
  const [source, setSource] = useState<AssistantSource>("greeting");
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatMutation = trpc.chat.sendMessage.useMutation();

  useEffect(() => {
    const saved = window.sessionStorage.getItem("recarguinha-history");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) setMessages(parsed);
    } catch { window.sessionStorage.removeItem("recarguinha-history"); }
  }, []);

  useEffect(() => {
    window.sessionStorage.setItem("recarguinha-history", JSON.stringify(messages.slice(-12)));
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener("md:open-assistant", open);
    return () => window.removeEventListener("md:open-assistant", open);
  }, []);

  useEffect(() => { if (isOpen) { setHasNewMessage(false); window.setTimeout(() => inputRef.current?.focus(), 260); } }, [isOpen]);

  const sendMessage = async (preset?: string) => {
    const messageText = (preset || inputValue).trim();
    if (!messageText || isLoading) return;
    const userMessage: ChatMessage = { id: `u-${Date.now()}`, type: "user", content: messageText, timestamp: Date.now() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await chatMutation.mutateAsync({ message: messageText, history: messages.slice(-6).map((message) => ({ role: message.type === "user" ? "user" : "assistant", content: message.content })) });
      setSource((response.source || "catalog") as AssistantSource);
      setAiAvailable(Boolean(response.aiAvailable));
      setMessages((current) => [...current, { id: `a-${Date.now()}`, type: "assistant", content: response.reply || "Não encontrei uma resposta agora. Tente novamente.", timestamp: Date.now() }]);
    } catch {
      setSource("generic");
      setMessages((current) => [...current, { id: `a-${Date.now()}`, type: "assistant", content: `${RECARGUINHA_PHRASES.error} Podes tentar novamente, abrir o catálogo ou falar com a equipa pelo WhatsApp: **+244 973 929 712**.`, timestamp: Date.now() }]);
    } finally { setIsLoading(false); }
  };

  const resetConversation = () => { setMessages([{ ...WELCOME, id: `welcome-${Date.now()}`, timestamp: Date.now() }]); setSource("greeting"); setAiAvailable(null); };
  const sourceLabel: Record<AssistantSource, string> = { ai: "IA com contexto do site", greeting: "Pronto para ajudar", catalog: "Catálogo atualizado", blog: "Blog atualizado", banners: "Campanhas ativas", payments: "Guia de pagamentos", tracking: "Acompanhamento seguro", delivery: "Guia de entrega", support: "Equipa de suporte", account: "Ajuda da conta", points: "Programa de pontos", affiliate: "Programa de afiliados", policy: "Políticas da loja", guide: "Guia MD", generic: "Suporte MD" };

  return <>
    <motion.button onClick={() => setIsOpen((open) => !open)} className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#171717] p-1.5 text-white shadow-[5px_5px_0_rgba(238,60,45,.92)] transition-colors hover:bg-[#ee3c2d] sm:bottom-6 sm:right-6 sm:h-auto sm:w-auto sm:gap-3 sm:rounded-none sm:px-4 sm:py-3" aria-label={isOpen ? `Fechar ${RECARGUINHA_NAME}` : `Abrir ${RECARGUINHA_NAME}`} whileHover={isHome ? undefined : { y: -2 }} whileTap={{ scale: .97 }}>
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#f5b721] text-black sm:h-9 sm:w-9 sm:rounded-none">{isOpen ? <X className="h-5 w-5" /> : <img src={RECARGUINHA_AVATAR_URL} alt="" className="h-full w-full rounded-full object-cover" />}{!isOpen && hasNewMessage && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#ee3c2d] ring-2 ring-[#171717]" />}</span>
      <span className="hidden text-left sm:block"><span className="block text-[9px] font-black uppercase tracking-[.15em] text-[#f5b721]">{aiAvailable === false ? "Modo factual" : aiAvailable ? "IA ativa" : "Assistente online"}</span><span className="block text-[11px] font-black uppercase tracking-[.12em]">{RECARGUINHA_NAME}</span></span>
    </motion.button>

    <AnimatePresence>{isOpen && <motion.section initial={{ opacity: 0, y: 26, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: .97 }} transition={{ type: "spring", stiffness: 340, damping: 28 }} className="fixed bottom-20 right-4 z-40 flex h-[min(560px,calc(100dvh-152px))] max-h-[calc(100dvh-152px)] min-h-0 w-[calc(100vw-32px)] max-w-[420px] flex-col overflow-hidden border border-black/30 bg-[#f7f5ef] shadow-[14px_14px_0_rgba(23,23,23,.24)] sm:bottom-24 sm:right-6 sm:h-[min(660px,calc(100dvh-106px))] sm:max-h-[calc(100dvh-106px)] sm:w-[410px]" aria-label={`Assistente virtual da ${RECARGUINHA_NAME}`}>
      <header className="relative overflow-hidden bg-[#171717] px-4 py-4 text-white sm:px-5 sm:py-5"><div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#f5b721]/20 blur-2xl" /><div className="relative flex items-start justify-between gap-4"><div className="flex gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#f5b721] bg-[#171717]"><img src={RECARGUINHA_AVATAR_URL} alt="" className="h-full w-full object-cover" /></span><div><p className="text-[9px] font-black uppercase tracking-[.16em] text-[#f5b721]">MD Recargas</p><h2 className="font-display mt-1 text-2xl font-black uppercase leading-[.82] tracking-[-.04em] sm:text-3xl">{RECARGUINHA_NAME}</h2><p className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-white/62"><span className="h-1.5 w-1.5 bg-[#f5b721]" />{sourceLabel[source]}</p></div></div><div className="flex gap-1"><button onClick={resetConversation} className="p-2 text-white/65 hover:text-[#f5b721]" title="Nova conversa" aria-label="Nova conversa"><Sparkles className="h-4 w-4" /></button><button onClick={() => setIsOpen(false)} className="p-2 text-white/65 hover:text-[#f5b721]" aria-label="Fechar assistente" title="Fechar assistente"><ChevronDown className="h-5 w-5" /></button></div></div></header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[linear-gradient(rgba(23,23,23,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(23,23,23,.04)_1px,transparent_1px)] bg-[size:24px_24px] p-3 sm:p-5"><div className="space-y-4">{messages.map((message) => <motion.div key={message.id} initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} className={message.type === "user" ? "flex justify-end" : "flex justify-start gap-2.5"}>{message.type === "assistant" && <span className="mt-1 h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#f5b721] bg-[#171717]"><img src={RECARGUINHA_AVATAR_URL} alt="" className="h-full w-full object-cover" /></span>}<div className={message.type === "user" ? "max-w-[85%] bg-[#ee3c2d] px-4 py-3 text-sm leading-6 text-white" : "max-w-[84%] border border-black/13 bg-[#fffefb] px-4 py-3 text-sm leading-6 text-black/76 shadow-[3px_3px_0_rgba(23,23,23,.06)]"}>{message.type === "assistant" ? <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-a:text-[#ee3c2d] prose-strong:text-black"><Streamdown>{message.content}</Streamdown></div> : <span className="whitespace-pre-wrap">{renderText(message.content)}</span>}<span className={message.type === "user" ? "mt-1 block text-right text-[9px] text-white/60" : "mt-1 block text-right text-[9px] text-black/36"}>{new Date(message.timestamp).toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" })}</span></div></motion.div>)}
        {messages.length === 1 && !isLoading && <div className="ml-9 flex flex-wrap gap-2 pt-1">{QUICK_PROMPTS.map((prompt) => <button key={prompt} onClick={() => sendMessage(prompt)} className="border border-black/15 bg-white px-3 py-2 text-left text-[10px] font-black uppercase tracking-[.08em] text-black/70 transition-colors hover:border-[#ee3c2d] hover:text-[#ee3c2d]">{prompt}</button>)}</div>}
        {isLoading && <div className="flex gap-2.5"><span className="mt-1 h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#f5b721] bg-[#171717]"><img src={RECARGUINHA_AVATAR_URL} alt="" className="h-full w-full object-cover" /></span><div className="flex gap-1 border border-black/13 bg-white px-4 py-4">{[0, 120, 240].map((delay) => <span key={delay} className="h-2 w-2 animate-bounce bg-[#ee3c2d]" style={{ animationDelay: `${delay}ms` }} />)}</div></div>}
        <div ref={messagesEndRef} /></div></div>
      <footer className="shrink-0 border-t border-black/15 bg-[#fffefb] p-2.5 sm:p-3"><div className="flex gap-2"><Input ref={inputRef} value={inputValue} onChange={(event) => setInputValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} disabled={isLoading} placeholder="Ex.: Quanto custa Free Fire?" className="h-12 flex-1 border-black/15 px-3 text-sm" /><Button onClick={() => sendMessage()} disabled={isLoading || !inputValue.trim()} className="h-12 w-12 rounded-none bg-[#171717] p-0 text-[#f5b721] hover:bg-[#ee3c2d] hover:text-white" aria-label="Enviar mensagem">{isLoading ? <Zap className="h-4 w-4 animate-pulse" /> : <Send className="h-4 w-4" />}</Button></div><p className="mt-2 flex items-center justify-center gap-1 text-[9px] font-semibold text-black/43"><ShieldCheck className="h-3 w-3 text-[#ee3c2d]" />{aiAvailable === false ? "Resposta factual do site" : "IA com contexto factual do site"}</p></footer>
    </motion.section>}</AnimatePresence>
  </>;
}
