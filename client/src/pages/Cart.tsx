import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/const";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { items, removeItem, updateQuantity, totalAmount, clearCart } = useCart();
  const totalShippingCost = items.reduce((total, item) => total + (item.categoryType === "physical" ? (item.shippingCost || 0) * item.quantity : 0), 0);
  const hasPhysicalProduct = items.some((item) => item.categoryType === "physical");
  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const hasLongSummary = items.length > 4;

  if (!items.length) {
    return (
      <div className="min-h-screen bg-[#f8f6f0]"><Header /><main className="container flex min-h-[60vh] items-center justify-center py-12"><motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg border border-black/15 bg-white p-8 text-center sm:p-12"><span className="mx-auto flex h-16 w-16 items-center justify-center bg-[#171717] text-[#f5b721]"><ShoppingBag className="h-7 w-7" /></span><p className="md-section-kicker mt-6">Seu carrinho</p><h1 className="font-display mt-3 text-6xl font-black uppercase leading-[.78] tracking-[-.05em]">Ainda está<br />vazio.</h1><p className="mx-auto mt-6 max-w-sm text-sm leading-7 text-black/55">Escolha uma recarga no catálogo para começar a sua próxima compra.</p><RecarguinhaHint compact pose="emptyCart" message={RECARGUINHA_PHRASES.emptyCart} className="mx-auto mt-6 text-left" /><Button onClick={() => setLocation("/produtos")} className="md-gold-button mt-8 h-13 rounded-none text-[10px] font-black uppercase tracking-[.14em]">Explorar recargas <ArrowRight className="ml-2 h-4 w-4" /></Button></motion.div></main><Footer /></div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main className="md-paper md-card-grid py-8 sm:py-10 md:py-14">
        <div className="container min-w-0">
          <div className="mb-7 flex flex-col gap-4 border-b border-black/15 pb-6 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="md-section-kicker">Pedido em preparação</p><h1 className="md-section-title mt-2">Seu carrinho</h1></div>
            <div className="flex items-center gap-2 text-right"><span className="h-2 w-2 bg-[#ee3c2d]" /><p className="text-sm text-black/50">{totalQuantity} {totalQuantity === 1 ? "unidade" : "unidades"} · {items.length} {items.length === 1 ? "produto" : "produtos"}</p></div>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
            <section className="min-w-0" aria-label="Produtos no carrinho">
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {items.map((item, index) => (
                    <motion.article key={item.cartItemId} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.24, delay: Math.min(index, 5) * 0.035 }} className="grid min-w-0 grid-cols-[72px_minmax(0,1fr)] gap-3 border border-black/12 bg-[#fbfaf6] p-3 shadow-[3px_3px_0_rgba(23,23,23,.04)] sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-5 sm:p-4">
                      {item.productImage ? <img src={item.productImage} alt={item.productName} className="h-[72px] w-[72px] shrink-0 object-cover sm:h-24 sm:w-24" /> : <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center bg-[#e7e3d9] sm:h-24 sm:w-24"><ShoppingBag className="h-7 w-7 text-black/30" /></div>}
                      <div className="min-w-0">
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h2 className="break-words font-display text-lg font-black uppercase leading-[.92] tracking-[-.025em] sm:truncate sm:text-3xl sm:leading-none">{item.productName}</h2>
                            {item.gameName && <p className="mt-2 flex min-w-0 items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-black/45"><Tag className="h-3 w-3 shrink-0 text-[#ee3c2d]" /><span className="truncate">{item.gameName}</span></p>}
                          </div>
                          <button onClick={() => removeItem(item.cartItemId)} className="shrink-0 p-1 text-black/35 transition-colors hover:text-[#ee3c2d]" title="Remover item" aria-label={`Remover ${item.productName}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center border border-black/20 bg-white" aria-label={`Quantidade de ${item.productName}`}>
                            <button onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)} className="p-2.5 transition-colors hover:bg-black/5 active:scale-95" aria-label="Diminuir quantidade"><Minus className="h-3.5 w-3.5" /></button>
                            <Input type="number" min="1" value={item.quantity} onChange={(event) => updateQuantity(item.cartItemId, parseInt(event.target.value) || 1)} className="h-9 w-10 border-0 bg-transparent p-0 text-center text-sm font-black focus-visible:ring-0" aria-label="Quantidade" />
                            <button onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)} className="p-2.5 transition-colors hover:bg-black/5 active:scale-95" aria-label="Aumentar quantidade"><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                          <motion.p key={item.productPrice * item.quantity} initial={{ scale: 1.04 }} animate={{ scale: 1 }} className="font-display text-2xl font-black tracking-[-.03em] text-[#ee3c2d] sm:text-3xl">{formatPrice(item.productPrice * item.quantity)}</motion.p>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>

              <div className="flex flex-col gap-2 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"><Button variant="ghost" onClick={() => setLocation("/produtos")} className="w-full justify-start rounded-none text-[10px] font-black uppercase tracking-[.12em] text-black/60 hover:bg-transparent hover:text-[#ee3c2d] sm:w-auto"><ArrowLeft className="mr-2 h-4 w-4" /> Continuar a comprar</Button><Button variant="ghost" onClick={clearCart} className="w-full justify-start rounded-none text-[10px] font-black uppercase tracking-[.12em] text-black/45 hover:bg-transparent hover:text-[#ee3c2d] sm:w-auto sm:justify-end"><Trash2 className="mr-2 h-4 w-4" /> Limpar carrinho</Button></div>
            </section>

            <aside className="h-fit min-w-0 border border-black/15 bg-[#171717] p-4 text-white shadow-[8px_8px_0_rgba(23,23,23,.12)] sm:p-6 lg:sticky lg:top-28" aria-label="Resumo da compra">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Resumo da compra</p><p className="mt-2 text-xs text-white/50">{items.length} {items.length === 1 ? "produto" : "produtos"} selecionados</p></div><ShoppingBag className="h-5 w-5 text-[#f5b721]" /></div>
              <div className={`mt-5 space-y-3 border-b border-white/15 pb-5 pr-1 ${hasLongSummary ? "max-h-64 overflow-y-auto overscroll-contain" : ""}`}>
                {items.map((item) => <div key={item.cartItemId} className="flex min-w-0 justify-between gap-3 text-sm"><span className="min-w-0 flex-1 break-words text-white/65">{item.productName}{item.quantity > 1 && <span className="ml-1 whitespace-nowrap text-white/35">×{item.quantity}</span>}</span><span className="shrink-0 font-semibold">{formatPrice(item.productPrice * item.quantity)}</span></div>)}
              </div>
              {hasLongSummary && <p className="mt-2 text-[10px] text-white/40">Deslize a lista para consultar todos os produtos.</p>}
              <div className="space-y-3 border-b border-white/15 py-5 text-sm"><div className="flex justify-between text-white/65"><span>Subtotal</span><span className="font-semibold text-white">{formatPrice(totalAmount)}</span></div><div className="flex justify-between text-white/65"><span>Entrega</span><span className={hasPhysicalProduct && totalShippingCost > 0 ? "font-semibold text-white" : "font-semibold text-[#f5b721]"}>{hasPhysicalProduct && totalShippingCost > 0 ? formatPrice(totalShippingCost) : "Grátis"}</span></div></div>
              <div className="flex items-end justify-between gap-3 py-5"><span className="text-[10px] font-black uppercase tracking-[.14em] text-white/60">Total</span><motion.span key={totalAmount + totalShippingCost} initial={{ scale: 1.04 }} animate={{ scale: 1 }} className="font-display text-3xl font-black tracking-[-.04em] text-[#f5b721] sm:text-4xl">{formatPrice(totalAmount + totalShippingCost)}</motion.span></div>
              <Button onClick={() => setLocation("/checkout")} className="md-gold-button h-14 w-full rounded-none text-[10px] font-black uppercase tracking-[.14em]">Finalizar compra <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <p className="mt-4 text-center text-[10px] leading-5 text-white/40">Você escolherá o método de pagamento na próxima etapa.</p>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
