import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice, getWhatsAppLink, PAYMENT_METHODS } from "@/const";
import { trpc } from "@/lib/trpc";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";
import { toast } from "sonner";
import { ArrowRight, Building2, CheckCircle2, ClipboardCopy, FileText, Home, MessageCircle, PackageCheck, Send, Upload } from "lucide-react";
import { motion } from "framer-motion";
import UploadProgressAnimation from "@/components/UploadProgressAnimation";

const ACCEPTED_PROOF_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

export default function OrderSuccess() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const orderNumber = searchParams.get("orderNumber") || "";
  const trackingToken = searchParams.get("trackingToken") || "";
  const customerName = searchParams.get("customerName") || "";
  const whatsappMessage = searchParams.get("msg") || "";
  const autoPaidFromUrl = searchParams.get("autoPaid") === "1";
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);
  const [paymentPhone, setPaymentPhone] = useState("");

  const orderQuery = trpc.orders.getByNumber.useQuery(
    {
      orderNumber,
      customerPhone: paymentPhone.trim().length >= 6 ? paymentPhone.trim() : undefined,
      trackingToken: trackingToken || undefined,
    },
    { enabled: Boolean(orderNumber && (trackingToken || paymentPhone.trim().length >= 6)), retry: 1 },
  );
  const submitProofMutation = trpc.orders.submitProof.useMutation();
  const order = orderQuery.data;
  const method = order ? PAYMENT_METHODS[order.paymentMethod as keyof typeof PAYMENT_METHODS] : undefined;
  const isAutoPaid = autoPaidFromUrl || Boolean(order && order.totalAmount === 0 && (order.pointsUsed > 0 || order.affiliateBalanceUsed > 0) && ["paid", "completed"].includes(order.status));
  const effectiveWhatsappMessage = whatsappMessage || (order ? isAutoPaid
    ? `Olá, o pedido *${order.orderNumber}* foi pago integralmente com benefícios.\nPontos usados: ${order.pointsUsed || 0}\nSaldo afiliado usado: ${formatPrice(order.affiliateBalanceUsed || 0)}\nPode confirmar o processamento, por favor?`
    : `Olá, preciso de ajuda com o pedido *${order.orderNumber}*.\nMétodo: ${method?.name || order.paymentMethod}\nReferência: ${order.paymentReference || order.orderNumber}\nTotal: ${formatPrice(order.totalAmount)}` : "");

  useEffect(() => {
    if (!orderNumber) {
      setLocation("/");
      return;
    }
    try {
      const savedPhone = sessionStorage.getItem(`md-payment-phone-${orderNumber}`);
      if (savedPhone) setPaymentPhone(savedPhone);
    } catch {}
  }, [orderNumber, setLocation]);

  useEffect(() => {
    if (order?.customerPhone && !paymentPhone) setPaymentPhone(order.customerPhone);
  }, [order?.customerPhone, paymentPhone]);

  const paymentRows = useMemo(() => {
    if (!method) return [];
    const rows: Array<{ label: string; value: string }> = [];
    if (method.number) rows.push({ label: order?.paymentMethod.startsWith("iban_") ? "IBAN" : "Número", value: method.number });
    if ("holder" in method && method.holder) rows.push({ label: "Titular", value: method.holder });
    if ("description" in method && method.description) rows.push({ label: "Instrução", value: method.description });
    return rows;
  }, [method, order?.paymentMethod]);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copiado.`);
    } catch {
      toast.error("Não foi possível copiar. Selecione o texto manualmente.");
    }
  };

  const handleProofChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!ACCEPTED_PROOF_TYPES.includes(file.type)) {
      toast.error("Envie uma imagem JPG, PNG, WEBP ou um PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("O comprovativo deve ter no máximo 5 MB.");
      return;
    }
    setProofFile(file);
  };

  const handleSubmitProof = async () => {
    if (!proofFile) {
      toast.error("Escolha o comprovativo antes de enviar.");
      return;
    }
    if (!trackingToken && paymentPhone.trim().length < 6) {
      toast.error("Informe o telefone usado no pedido ou abra o link seguro de acompanhamento.");
      return;
    }
    setIsSubmittingProof(true);
    try {
      const fileData = await readFileAsBase64(proofFile);
      await submitProofMutation.mutateAsync({
        orderNumber,
        customerPhone: paymentPhone.trim().length >= 6 ? paymentPhone.trim() : undefined,
        trackingToken: trackingToken || undefined,
        fileData,
        fileName: proofFile.name,
        mimeType: proofFile.type as "image/jpeg" | "image/png" | "image/webp" | "application/pdf",
      });
      toast.success("Comprovativo recebido. Aguarde a confirmação da equipa.");
      setProofFile(null);
      await orderQuery.refetch();
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível enviar o comprovativo. Verifique o ficheiro e tente novamente."));
    } finally {
      setIsSubmittingProof(false);
    }
  };

  if (!orderNumber) return null;

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main className="md-paper md-card-grid py-9 sm:py-12 md:py-18">
        <div className="container max-w-4xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid items-center gap-6 text-center lg:grid-cols-[minmax(0,1fr)_260px] lg:text-left">
            <RecarguinhaHint compact pose={isAutoPaid ? "orderSuccess" : "payment"} message={isAutoPaid ? RECARGUINHA_PHRASES.paid : RECARGUINHA_PHRASES.payment} className="mx-auto lg:order-2 lg:justify-self-end" />
            <div>
            <p className="md-section-kicker mt-6 sm:mt-8">Pedido criado com sucesso</p>
            <h1 className="font-display mt-3 text-5xl font-black uppercase leading-[.8] tracking-[-.055em] sm:text-7xl">{isAutoPaid ? <>Pagamento<br /><span className="text-[#24824d]">já confirmado.</span></> : <>Agora é só<br /><span className="text-[#ee3c2d]">efetuar o pagamento.</span></>}</h1>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-black/60">{isAutoPaid ? `${customerName ? `${customerName.split(" ")[0]}, ` : ""}este pedido foi totalmente pago com pontos e/ou saldo de afiliado. Não é necessário efetuar pagamento adicional nem enviar comprovativo.` : `${customerName ? `${customerName.split(" ")[0]}, ` : ""}use os dados abaixo, inclua a referência na descrição do pagamento e envie o comprovativo nesta mesma página.`}</p>
            </div>
          </motion.div>

          {order?.customerPhone && <Card className="mt-6 rounded-none border-black/15 shadow-none"><CardContent className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-black/50">Telefone usado na compra</p><p className="mt-1 text-base font-bold">{order.customerPhone}</p></CardContent></Card>}
          {!order && !isAutoPaid && <Card className="mt-6 rounded-none border-black/15 shadow-none"><CardContent className="space-y-2 p-5"><Label htmlFor="paymentPhone">Telefone usado na compra</Label><Input id="paymentPhone" type="tel" value={paymentPhone} onChange={(e) => { setPaymentPhone(e.target.value); try { sessionStorage.setItem(`md-payment-phone-${orderNumber}`, e.target.value); } catch {} }} placeholder="Ex: 923 000 000" /><p className="text-xs text-black/55">Precisamos deste número para confirmar que o pedido é seu.</p></CardContent></Card>}
          {!isAutoPaid && <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .12 }} className="mt-8 sm:mt-10 grid gap-4 lg:grid-cols-[.82fr_1.18fr]">
            <Card className="rounded-none border-[#171717] bg-[#171717] text-white shadow-none"><CardContent className="p-6 sm:p-8"><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Número do pedido</p><p className="mt-3 font-mono text-3xl font-black tracking-[.12em] text-white sm:text-4xl">{orderNumber}</p><p className="mt-6 text-[10px] font-black uppercase tracking-[.15em] text-[#f5b721]">Referência para descrição</p><button onClick={() => copy(order?.paymentReference || orderNumber, "Referência")} className="mt-3 flex w-full items-center justify-between border border-[#f5b721]/55 bg-white/5 px-4 py-3 text-left font-mono text-xl font-black tracking-[.18em] text-white transition-colors hover:bg-[#f5b721] hover:text-black"><span>{order?.paymentReference || "A gerar..."}</span><ClipboardCopy className="h-4 w-4" /></button><p className="mt-3 text-xs leading-5 text-white/55">Escreva esta referência na descrição, mensagem ou observação do pagamento.</p></CardContent></Card>

            <Card className="rounded-none border-black/15 bg-[#fbfaf6] shadow-none"><CardContent className="p-6 sm:p-8"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center bg-[#f5b721] text-black"><Building2 className="h-5 w-5" /></span><div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#ee3c2d]">Método selecionado</p><h2 className="font-display text-3xl font-black uppercase leading-none">{method?.name || "A carregar..."}</h2></div></div><div className="mt-6 space-y-3">{paymentRows.length ? paymentRows.map((row) => <div key={row.label} className="border-l-2 border-[#f5b721] bg-black/[.035] px-4 py-3"><p className="text-[9px] font-black uppercase tracking-[.14em] text-black/48">{row.label}</p><div className="mt-1 flex items-center justify-between gap-3"><p className="break-all text-sm font-bold text-[#171717]">{row.value}</p><button onClick={() => copy(row.value, row.label)} className="shrink-0 p-1.5 text-[#ee3c2d] hover:bg-[#ee3c2d] hover:text-white" aria-label={`Copiar ${row.label}`}><ClipboardCopy className="h-4 w-4" /></button></div></div>) : <p className="text-sm text-black/60">Os dados deste método serão confirmados pela equipa no WhatsApp.</p>}</div>{order && <p className="mt-6 border-t border-black/10 pt-4 text-sm font-semibold">Total a pagar: <span className="font-display text-2xl text-[#ee3c2d]">{formatPrice(order.totalAmount)}</span></p>}</CardContent></Card>
          </motion.div>}

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .22 }} className="mt-5"><Card className="rounded-none border-[#f5b721] bg-[#fff8e6] shadow-none"><CardContent className="p-6 sm:p-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#ee3c2d]">{isAutoPaid ? "Pagamento confirmado" : "Passo final"}</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.86]">{isAutoPaid ? "Pedido pronto para processamento." : "Envie o comprovativo."}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-black/65">{isAutoPaid ? "Os benefícios cobriram 100% do valor. A equipa já pode processar a entrega sem aguardar pagamento." : <>Depois do envio, o pedido continua <strong>Pendente</strong> até a equipa validar o pagamento no painel administrativo.</>}</p></div>{isAutoPaid ? <span className="inline-flex items-center gap-2 border border-green-600 bg-green-50 px-3 py-2 text-[10px] font-black uppercase tracking-[.1em] text-green-800"><CheckCircle2 className="h-4 w-4" /> Pago com benefícios</span> : order?.proofUrl && <span className="inline-flex items-center gap-2 border border-green-600 bg-green-50 px-3 py-2 text-[10px] font-black uppercase tracking-[.1em] text-green-800"><PackageCheck className="h-4 w-4" /> Comprovativo enviado</span>}</div>{isAutoPaid ? <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="border border-green-200 bg-green-50 p-4"><p className="text-[9px] font-black uppercase tracking-[.12em] text-green-700">Total pago</p><p className="mt-2 font-display text-3xl font-black text-green-800">0,00 Kz</p></div><div className="border border-amber-200 bg-amber-50 p-4"><p className="text-[9px] font-black uppercase tracking-[.12em] text-amber-700">Pontos usados</p><p className="mt-2 font-display text-3xl font-black text-amber-900">{order?.pointsUsed || 0}</p></div><div className="border border-violet-200 bg-violet-50 p-4"><p className="text-[9px] font-black uppercase tracking-[.12em] text-violet-700">Saldo afiliado</p><p className="mt-2 font-display text-3xl font-black text-violet-900">{formatPrice(order?.affiliateBalanceUsed || 0)}</p></div></div> : order?.proofUrl ? <div className="mt-6 flex flex-col gap-3 sm:flex-row"><a href={order.proofUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 border border-[#171717] bg-white px-5 text-[10px] font-black uppercase tracking-[.12em] text-[#171717] hover:bg-[#171717] hover:text-white"><FileText className="h-4 w-4" /> Ver comprovativo enviado</a><p className="self-center text-sm text-black/60">Estado atual: <strong>{order.status === "paid" ? "Pago" : order.status}</strong></p></div> : isSubmittingProof ? <UploadProgressAnimation /> : <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]"><div><Label htmlFor="proofFile">Imagem ou PDF do comprovativo</Label><Input id="proofFile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleProofChange} disabled={isSubmittingProof} className="mt-2 bg-white" />{proofFile && <p className="mt-2 text-xs font-semibold text-black/62">Selecionado: {proofFile.name}</p>}</div><div className="sm:pt-7"><Button onClick={handleSubmitProof} disabled={!proofFile || isSubmittingProof || submitProofMutation.isPending || orderQuery.isLoading} className="md-gold-button h-12 w-full rounded-none px-5 text-[10px] font-black uppercase tracking-[.12em]"><Upload className="mr-2 h-4 w-4" /> Enviar comprovativo</Button></div></div>}</CardContent></Card></motion.section>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .32 }} className="mt-7 grid gap-3 sm:grid-cols-3">
            {effectiveWhatsappMessage && <Button onClick={() => { window.location.href = getWhatsAppLink(effectiveWhatsappMessage); }} className="h-14 rounded-none bg-[#24824d] text-[10px] font-black uppercase tracking-[.12em] text-white hover:bg-[#171717]"><MessageCircle className="mr-2 h-4 w-4" /> {isAutoPaid ? "Falar com a equipa" : "Continuar no WhatsApp"}</Button>}
            <Button onClick={() => { const code = order?.trackingToken || trackingToken; setLocation(code ? `/pedido/${encodeURIComponent(code)}` : "/acompanhar-pedido"); }} className="md-gold-button h-14 rounded-none text-[10px] font-black uppercase tracking-[.12em]">Acompanhar pedido <ArrowRight className="ml-2 h-4 w-4" /></Button>
            <Button onClick={() => setLocation("/")} variant="outline" className="h-14 rounded-none border-black/25 text-[10px] font-black uppercase tracking-[.12em] hover:bg-[#171717] hover:text-white"><Home className="mr-2 h-4 w-4" /> Voltar ao início</Button>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
