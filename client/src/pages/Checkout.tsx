import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { formatPrice, PAYMENT_METHODS, getWhatsAppLink } from "@/const";
import { POINT_VALUE_CENTS } from "@shared/const";
import { getStoredAffiliateCode, normalizeAffiliateCode } from "@/lib/affiliate";
import { trpc } from "@/lib/trpc";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import RecarguinhaHint from "@/components/RecarguinhaHint";
import { RECARGUINHA_PHRASES } from "@/lib/mascot";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, AlertCircle, History, Gamepad2 } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";


type PaymentMethod = keyof typeof PAYMENT_METHODS;

// Helper: check if item is Free Fire category
function isFreeFire(gameName: string): boolean {
  const ffNames = ["free fire", "freefire", "ff", "garena free fire"];
  return ffNames.some(n => gameName.toLowerCase().includes(n));
}

type CheckoutGameData = { playerId: string; playerNickname: string };
type FreeFireUnit = {
  unitKey: string;
  cartItemId: string;
  unitIndex: number;
  item: CartItem;
};

function getFreeFireUnitKey(cartItemId: string, unitIndex: number): string {
  return `${cartItemId}::unit-${unitIndex}`;
}

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { items, totalAmount, clearCart } = useCart();

  const hasPhysicalProduct = items.some(item => item.categoryType === 'physical');
  const totalShippingCost = items.reduce((acc, item) => acc + (item.categoryType === 'physical' ? item.shippingCost || 0 : 0), 0);
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const gameDataQuery = trpc.user.gameData.useQuery(undefined, { 
    enabled: !!user,
    retry: false,
    staleTime: 30000,
  });

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    whatsappOptIn: false,
    paymentMethod: "express" as PaymentMethod,
    notes: "",
    usePoints: 0,
    useAffiliateBalance: 0,
    affiliateCode: "",
    deliveryAddress: "",
    deliveryDate: "",
  });

  const orderSubtotal = totalAmount + totalShippingCost;
  const affiliateBalanceDiscount = formData.useAffiliateBalance;
  const maxRedeemablePoints = Math.min(user?.points || 0, Math.floor(Math.max(0, orderSubtotal - affiliateBalanceDiscount) / POINT_VALUE_CENTS));
  const pointsDiscount = formData.usePoints * POINT_VALUE_CENTS;
  const totalDiscount = pointsDiscount + affiliateBalanceDiscount;
  const payableTotal = Math.max(0, orderSubtotal - totalDiscount);
  const affiliateValidationQuery = trpc.affiliate.validateCode.useQuery(
    { code: formData.affiliateCode },
    { enabled: formData.affiliateCode.trim().length >= 3, retry: false, staleTime: 30000 },
  );

  const [gameDataByCartItem, setGameDataByCartItem] = useState<Record<string, CheckoutGameData>>(() => {
    // Inicializa o estado a partir do sessionStorage para evitar perda de dados em reloads.
    try {
      const saved = sessionStorage.getItem('checkoutGameData');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Error parsing gameData from sessionStorage", e);
      return {};
    }
  });
  // Efeito para salvar o gameDataByCartItem no sessionStorage sempre que ele mudar.
  useEffect(() => {
    try {
      sessionStorage.setItem('checkoutGameData', JSON.stringify(gameDataByCartItem));
    } catch (e) {
      console.error("Error saving gameData to sessionStorage", e);
    }
  }, [gameDataByCartItem]);

  // Limpa o sessionStorage quando o carrinho é limpo ou o componente é desmontado.
  useEffect(() => {
    return () => {
      sessionStorage.removeItem('checkoutGameData');
    };
  }, []);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");
  const [showRedirectModal, setShowRedirectModal] = useState(false);

  // ========== FREE FIRE ID VERIFICATION STATE ==========
  const ffDigitalItems = useMemo(
    () => items.filter(item => item.productSubtype === 'digital_game' && isFreeFire(item.gameName)),
    [items],
  );
  const ffUnits = useMemo<FreeFireUnit[]>(
    () => ffDigitalItems.flatMap((item) => Array.from({ length: item.quantity }, (_, unitIndex) => ({
      unitKey: getFreeFireUnitKey(item.cartItemId, unitIndex),
      cartItemId: item.cartItemId,
      unitIndex,
      item,
    }))),
    [ffDigitalItems],
  );
  const hasMultipleFFItems = ffUnits.length > 1;
  
  const [ffSameIdForAll, setFfSameIdForAll] = useState<boolean | null>(null); // null = not asked yet
  const [ffSharedId, setFfSharedId] = useState("");
  const [ffSharedNickname, setFfSharedNickname] = useState("");
  const [ffSharedVerified, setFfSharedVerified] = useState(false);
  const [ffVerifyingShared, setFfVerifyingShared] = useState(false);
  
  // Per-product verification status
  const [ffVerified, setFfVerified] = useState<Record<string, boolean>>({});
  const [ffVerifying, setFfVerifying] = useState<Record<string, boolean>>({});
  
  const verifyFFMutation = trpc.freefire.verifyId.useMutation();
  const saveFFIdMutation = trpc.freefire.saveId.useMutation();
  const removeFFIdMutation = trpc.freefire.removeId.useMutation();
  const saveGameIdMutation = trpc.user.saveGameId.useMutation();
  
  // Query para listar IDs salvos (Free Fire)
  const savedFFIdsQuery = trpc.freefire.listSavedIds.useQuery(undefined, {
    enabled: !!user,
    retry: false,
  });

  // Query para listar IDs salvos (Geral)
  const savedGameIdsQuery = trpc.user.listGameIds.useQuery({}, {
    enabled: !!user,
    retry: false,
  });

  // Query para dados de jogo do perfil
  const profileGameDataQuery = trpc.user.gameData.useQuery(undefined, {
    enabled: !!user,
    retry: false,
  });
  
  const [showSavedIds, setShowSavedIds] = useState(false);
  // ========== END FF STATE ==========

  const createBatchMutation = trpc.orders.createBatch.useMutation();

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        customerName: prev.customerName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "",
        customerEmail: prev.customerEmail || user.email || "",
        customerPhone: prev.customerPhone || user.phone || "",
      }));
    }
    try {
      const savedRef = getStoredAffiliateCode();
      if (savedRef) {
        setFormData(prev => ({ ...prev, affiliateCode: savedRef }));
      }
    } catch (e) {
      console.error("Erro ao acessar localStorage:", e);
    }
  }, [user]);

  // Quando o mesmo ID é escolhido, aplica-o a cada unidade do Free Fire.
  useEffect(() => {
    if (ffSameIdForAll && ffSharedVerified && ffSharedId) {
      const updated = { ...gameDataByCartItem };
      ffUnits.forEach((unit) => {
        updated[unit.unitKey] = { playerId: ffSharedId, playerNickname: ffSharedNickname };
      });
      setGameDataByCartItem(updated);
      const verifiedMap = { ...ffVerified };
      ffUnits.forEach((unit) => { verifiedMap[unit.unitKey] = true; });
      setFfVerified(verifiedMap);
    }
  }, [ffSameIdForAll, ffSharedVerified, ffSharedId, ffSharedNickname, ffUnits]);

  if (items.length === 0) {
    setLocation("/carrinho");
    return null;
  }

  // ========== FREE FIRE VERIFICATION FUNCTIONS ==========
  const handleVerifyFF = async (uid: string, cartItemId?: string) => {
    if (!uid || uid.trim().length < 3) {
      toast.error("Por favor, insira um ID válido (mínimo 3 caracteres)");
      return;
    }

    // NOVA LÓGICA: Se o ID já estiver nos salvos, não precisa verificar na API
    const savedId = savedFFIdsQuery.data?.find(s => s.playerId === uid.trim());
    if (savedId) {
      toast.success(`ID encontrado no histórico! Nickname: ${savedId.playerNickname}`);
      
      if (cartItemId !== undefined) {
        setGameDataByCartItem(prev => ({
          ...prev,
          [cartItemId]: { playerId: uid.trim(), playerNickname: savedId.playerNickname }
        }));
        setFfVerified(prev => ({ ...prev, [cartItemId]: true }));
      } else {
        setFfSharedNickname(savedId.playerNickname);
        setFfSharedVerified(true);
        const updated = { ...gameDataByCartItem };
        ffUnits.forEach((unit) => {
          updated[unit.unitKey] = { playerId: uid.trim(), playerNickname: savedId.playerNickname };
        });
        setGameDataByCartItem(updated);
        const verifiedMap = { ...ffVerified };
        ffUnits.forEach((unit) => { verifiedMap[unit.unitKey] = true; });
        setFfVerified(verifiedMap);
      }
      return;
    }

    if (cartItemId !== undefined) {
      setFfVerifying(prev => ({ ...prev, [cartItemId]: true }));
    } else {
      setFfVerifyingShared(true);
    }

    try {
      const result = await verifyFFMutation.mutateAsync({ uid: uid.trim() });
      
      if (result.success) {
        toast.success(`ID verificado! Nickname: ${result.nickname}`);
        
        if (user) {
          try {
            await saveFFIdMutation.mutateAsync({
              playerId: uid.trim(),
              playerNickname: result.nickname,
            });
            await savedFFIdsQuery.refetch();
          } catch (saveError: any) {
            console.warn("Aviso ao salvar ID:", saveError);
          }
        }
        
        if (cartItemId !== undefined) {
          setGameDataByCartItem(prev => ({
            ...prev,
            [cartItemId]: { playerId: uid.trim(), playerNickname: result.nickname }
          }));
          setFfVerified(prev => ({ ...prev, [cartItemId]: true }));
        } else {
          setFfSharedNickname(result.nickname);
          setFfSharedVerified(true);
          const updated = { ...gameDataByCartItem };
          ffUnits.forEach((unit) => {
            updated[unit.unitKey] = { playerId: uid.trim(), playerNickname: result.nickname };
          });
          setGameDataByCartItem(updated);
          const verifiedMap = { ...ffVerified };
          ffUnits.forEach((unit) => { verifiedMap[unit.unitKey] = true; });
          setFfVerified(verifiedMap);
        }
      }
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível verificar este ID do Free Fire."));
      if (cartItemId !== undefined) {
        setFfVerified(prev => ({ ...prev, [cartItemId]: false }));
      } else {
        setFfSharedVerified(false);
      }
    } finally {
      if (cartItemId !== undefined) {
        setFfVerifying(prev => ({ ...prev, [cartItemId]: false }));
      } else {
        setFfVerifyingShared(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Produtos Free Fire são validados por unidade; os demais preservam o campo atual.
      for (const item of items) {
        if (item.productSubtype !== 'digital_game') continue;
        if (isFreeFire(item.gameName)) {
          const itemUnits = ffUnits.filter((unit) => unit.cartItemId === item.cartItemId);
          const missingUnit = itemUnits.find((unit) => {
            const unitData = gameDataByCartItem[unit.unitKey];
            return !ffVerified[unit.unitKey] || !unitData?.playerId;
          });
          if (missingUnit) {
            toast.error(`Por favor, verifique o ID do Free Fire para ${item.productName} — unidade ${missingUnit.unitIndex + 1}`);
            setIsSubmitting(false);
            return;
          }
          continue;
        }

        const gameData = gameDataByCartItem[item.cartItemId];
        if (item.requiresPlayerId === 1 && !gameData?.playerId) {
          toast.error(`Por favor, informe o ID para ${item.productName}`);
          setIsSubmitting(false);
          return;
        }
      }

      const orderItems = items
        .filter(item => item && item.productId && item.quantity > 0)
        .flatMap(item => {
          const baseItem = {
            productId: item.productId,
            variantId: item.variantId,
            productName: item.productName,
            productPrice: item.productPrice,
            gameName: item.gameName,
          };

          if (!isFreeFire(item.gameName)) {
            const gameData = gameDataByCartItem[item.cartItemId];
            return [{
              ...baseItem,
              quantity: item.quantity,
              playerId: gameData?.playerId || "",
              playerNickname: gameData?.playerNickname || undefined,
            }];
          }

          const units = ffUnits.filter((unit) => unit.cartItemId === item.cartItemId);
          if (ffSameIdForAll !== false || units.length <= 1) {
            const sharedData = units[0] ? gameDataByCartItem[units[0].unitKey] : undefined;
            return [{
              ...baseItem,
              quantity: item.quantity,
              playerId: sharedData?.playerId || "",
              playerNickname: sharedData?.playerNickname || undefined,
            }];
          }

          return units.map((unit) => {
            const gameData = gameDataByCartItem[unit.unitKey];
            return {
              ...baseItem,
              quantity: 1,
              playerId: gameData?.playerId || "",
              playerNickname: gameData?.playerNickname || undefined,
            };
          });
        });

      if (orderItems.length === 0) {
        toast.error("Seu carrinho está vazio ou contém itens inválidos.");
        setIsSubmitting(false);
        return;
      }

      const result = await createBatchMutation.mutateAsync({
        customerName: formData.customerName,
        customerEmail: formData.customerEmail || undefined,
        customerPhone: formData.customerPhone,
        whatsappOptIn: formData.whatsappOptIn,
        totalAmount: orderSubtotal,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes || undefined,
        items: orderItems,
        usePoints: formData.usePoints,
        useAffiliateBalance: formData.useAffiliateBalance,
        affiliateCode: formData.affiliateCode || undefined,
        deliveryAddress: hasPhysicalProduct ? formData.deliveryAddress : undefined,
        deliveryDate: hasPhysicalProduct ? formData.deliveryDate : undefined,
      });

      // Salvar IDs no histórico e disparar Webhooks de forma não-bloqueante
      (async () => {
        // 1. Salvar histórico de IDs (em paralelo)
        if (user) {
          try {
            const saveTasks = orderItems.map(item => 
              saveGameIdMutation.mutateAsync({
                gameType: item.gameName,
                gameId: item.playerId,
                gameNickname: item.playerNickname,
              }).catch(err => console.warn("Erro ao salvar ID:", err))
            );
            await Promise.all(saveTasks);
          } catch (e) { console.error("Erro geral no histórico:", e); }
        }

        // 2. Webhook n8n
        try {
          const paymentDetails = PAYMENT_METHODS[formData.paymentMethod];
          fetch('https://mdrecargas.app.n8n.cloud/webhook/pedido', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderNumber: result.orderNumber,
              customerName: formData.customerName,
              customerEmail: formData.customerEmail || "N/A",
              customerPhone: formData.customerPhone,
              paymentMethod: formData.paymentMethod,
              paymentMethodLabel: paymentDetails?.name || formData.paymentMethod,
              totalAmount: payableTotal,
              items: orderItems,
              timestamp: new Date().toISOString()
            }),
          }).catch(err => console.error('Erro ao enviar webhook n8n:', err));
        } catch (err) {
          console.error('Erro ao preparar webhook n8n:', err);
        }
      })();

      const paymentInfo = PAYMENT_METHODS[formData.paymentMethod];
      const autoPaid = result.autoPaid === true;
      let message = `*Novo Pedido - Morásio Digital*\n` +
        `*Número do Pedido:* ${result.orderNumber}\n\n` +
        `*Cliente:* ${formData.customerName}\n` +
        `*Telefone:* ${formData.customerPhone}\n` +
        `*Email:* ${formData.customerEmail || "N/A"}\n\n` +
        `*Itens do Pedido:*\n`;

      orderItems.forEach((item) => {
        message += `\n• ${item.gameName}\n` +
          `  Produto: ${item.productName}\n` +
          `  Quantidade: ${item.quantity}\n` +
          `  ID do Jogador: ${item.playerId || "N/A"}\n` +
          `  Nickname: ${item.playerNickname || "N/A"}\n` +
          `  Valor: ${formatPrice(item.productPrice * item.quantity)}\n`;
      });

      const totalWithDiscount = payableTotal;
      message += `\n*Estado do pagamento:* ${autoPaid ? "PAGO — coberto integralmente por benefícios" : "Aguardando pagamento"}\n`;
      message += `*Pontos usados:* ${formData.usePoints || 0}\n`;
      message += `*Saldo afiliado usado:* ${formatPrice(formData.useAffiliateBalance || 0)}\n`;
      message += `*Total:* ${formatPrice(totalWithDiscount)}\n`;
      if (!autoPaid) {
        message += `*Método de Pagamento:* ${paymentInfo?.name || formData.paymentMethod}\n`;
        message += `*Referência de Pagamento:* ${result.paymentReference || result.orderNumber}\n`;
        message += `Use a referência acima na descrição do pagamento e envie o comprovativo na página do pedido.\n`;
      } else {
        message += `O pedido não requer pagamento adicional nem envio de comprovativo.\n`;
      }
      const trackingQuery = result.trackingToken ? `?trackingToken=${encodeURIComponent(result.trackingToken)}` : "";
      const trackingLink = `${window.location.origin}/pedido/${encodeURIComponent(result.orderNumber)}${trackingQuery}`;
      message += `\n🔗 *Acompanhe seu pedido:* ${trackingLink}`;

      setWhatsappMessage(message);
      setCreatedOrderNumber(result.orderNumber);
      
      sessionStorage.removeItem('checkoutGameData');
      sessionStorage.setItem(`md-payment-phone-${result.orderNumber}`, formData.customerPhone);
      clearCart();
      setIsSubmitting(false);

      // A etapa seguinte mostra as instruções do método escolhido e recebe o comprovativo.
      // O WhatsApp continua opcional e é iniciado pelo próprio cliente.
      window.location.href = `/sucesso?orderNumber=${encodeURIComponent(result.orderNumber)}&customerName=${encodeURIComponent(formData.customerName)}&autoPaid=${autoPaid ? "1" : "0"}&trackingToken=${encodeURIComponent(result.trackingToken || "")}&msg=${encodeURIComponent(message)}`;

      toast.success("Pedido criado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao criar pedido:", error);
      toast.error(getFriendlyErrorMessage(error, "Não foi possível processar o pedido. Verifique os dados e tente novamente."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const nonFFDigitalGameItems = items.filter(item => item.productSubtype === 'digital_game' && !isFreeFire(item.gameName));

  return (
    <div className="checkout-page min-h-screen flex flex-col bg-[#f8f6f0] text-[#171717]">
      <Header />
      <main className="md-paper md-card-grid flex-1 py-8 sm:py-12">
        <div className="container">
          <div className="mb-7 border-b border-black/15 pb-6"><div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_260px]"><div>
            <p className="md-section-kicker">Última etapa</p>
            <h1 className="md-section-title mt-2">Finalizar compra</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-black/55">Confirme os seus dados, informe os dados corretos do jogo e escolha o método de pagamento. Nesta etapa ainda não será cobrado nenhum valor: primeiro criamos o pedido e mostramos as instruções.</p>
            </div><RecarguinhaHint compact pose="payment" message={RECARGUINHA_PHRASES.checkout} className="mx-auto lg:justify-self-end" /></div></div>

          <section aria-labelledby="checkout-order-overview" className="mb-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
            <Card className="overflow-hidden rounded-none border-black/15 bg-[#fbfaf6] text-[#171717] shadow-[8px_8px_0_rgba(23,23,23,.07)]">
              <CardHeader className="border-b border-black/10 pb-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="md-section-kicker">Resumo imediato</p>
                    <CardTitle id="checkout-order-overview" className="mt-2 text-xl sm:text-2xl">Os seus produtos</CardTitle>
                  </div>
                  <span className="border border-black/15 bg-white px-3 py-2 text-[10px] font-black uppercase tracking-[.12em] text-black/55">{items.length} {items.length === 1 ? "item" : "itens"}</span>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <div key={`top-${item.cartItemId}`} className="flex min-w-0 gap-3 border border-black/10 bg-white p-3 transition-shadow hover:shadow-[4px_4px_0_rgba(245,183,33,.35)]">
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden border border-black/10 bg-[#171717]">
                        {item.productImage ? <img src={item.productImage} alt={item.productName} className="h-full w-full object-cover" loading="eager" /> : <div className="flex h-full w-full items-center justify-center text-[#f5b721]"><Gamepad2 className="h-7 w-7" /></div>}
                        <span className="absolute bottom-1 right-1 bg-[#171717]/85 px-1.5 py-0.5 text-[10px] font-black text-white">x{item.quantity}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-black uppercase leading-4">{item.productName}</p>
                        <p className="mt-1 truncate text-[10px] uppercase tracking-[.08em] text-black/45">{item.gameName}</p>
                        <div className="mt-3 flex items-end justify-between gap-2">
                          <span className="text-[10px] font-semibold text-black/50">{formatPrice(item.productPrice)} cada</span>
                          <span className="shrink-0 text-sm font-black text-[#ee3c2d]">{formatPrice(item.productPrice * item.quantity)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-none border-[#171717] bg-[#171717] text-white shadow-[8px_8px_0_rgba(238,60,45,.16)]">
              <CardContent className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5b721]">Total atualizado</p>
                  <p className="mt-3 font-display text-4xl font-black tracking-[-.04em] text-white sm:text-5xl">{formatPrice(payableTotal)}</p>
                  <p className="mt-2 text-xs leading-5 text-white/55">Inclui quantidades, descontos, pontos e saldo afiliado já aplicados.</p>
                </div>
                <div className="space-y-2 border-t border-white/15 pt-4 text-xs">
                  <div className="flex justify-between gap-3"><span className="text-white/55">Subtotal</span><span>{formatPrice(orderSubtotal)}</span></div>
                  {totalDiscount > 0 && <div className="flex justify-between gap-3 text-[#f5b721]"><span>Benefícios</span><span>-{formatPrice(totalDiscount)}</span></div>}
                  <div className="flex items-center gap-2 pt-1 text-[10px] font-black uppercase tracking-[.1em] text-white/55"><span className="h-2 w-2 bg-[#f5b721]" />Revise antes de continuar</div>
                </div>
              </CardContent>
            </Card>
          </section>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                
                <Card className="rounded-none border-black/15 bg-[#fbfaf6] text-[#171717] shadow-none">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Informações do Cliente</CardTitle>
                    <p className="mt-2 text-xs leading-5 text-black/55">Usaremos estes dados para confirmar o pedido, enviar a referência de pagamento e entrar em contacto se for necessário. O telefone/WhatsApp é obrigatório para atendimento.</p>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <Label htmlFor="customerName" className="text-sm">Nome Completo *</Label>
                        <Input id="customerName" required value={formData.customerName} onChange={(e) => setFormData({ ...formData, customerName: e.target.value })} placeholder="Seu nome completo" className="mt-1" />
                      </div>
                      <div>
                        <Label htmlFor="customerPhone" className="text-sm">Telefone/WhatsApp *</Label>
                        <Input id="customerPhone" required value={formData.customerPhone} onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })} placeholder="Ex: 923000000" className="mt-1" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="customerEmail" className="text-sm">E-mail (Opcional)</Label>
                      <Input id="customerEmail" type="email" value={formData.customerEmail} onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })} placeholder="seu@email.com" className="mt-1" />
                    </div>
                    <label className="flex items-start gap-3 border border-black/10 bg-white/70 p-3 text-xs leading-5 text-black/65">
                      <input type="checkbox" checked={formData.whatsappOptIn}
                        onChange={(e) => setFormData({ ...formData, whatsappOptIn: e.target.checked })}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#24824d]" />
                      <span>Autorizo receber notificações automáticas sobre este pedido por WhatsApp. Esta autorização é apenas para atualizações da compra e não inclui publicidade.</span>
                    </label>
                  </CardContent>
                </Card>

                <Card className="rounded-none border-[#f5b721] bg-[#fff8e6] text-[#171717] shadow-none">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">Convite e benefícios</CardTitle>
                    <p className="text-sm leading-6 text-black/60">O código de convite é opcional. Quando entrou por um link de afiliado, ele já aparece preenchido. Pontos e saldo de afiliado são descontados do total antes de criar o pedido.</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="affiliateCode" className="text-sm">Código de convite</Label>
                      <div className="mt-1 flex gap-2">
                        <Input
                          id="affiliateCode"
                          value={formData.affiliateCode}
                          onChange={(e) => setFormData({ ...formData, affiliateCode: normalizeAffiliateCode(e.target.value) })}
                          placeholder="Ex.: MDJOAO123"
                          maxLength={50}
                          className="font-mono uppercase"
                        />
                      </div>
                      {formData.affiliateCode && (
                        <p className={`mt-2 text-xs ${affiliateValidationQuery.data?.valid ? "text-green-700" : affiliateValidationQuery.isLoading ? "text-black/50" : "text-red-700"}`}>
                          {affiliateValidationQuery.isLoading ? "Validando código…" : affiliateValidationQuery.data?.valid ? `Convite válido${affiliateValidationQuery.data.affiliateName ? ` de ${affiliateValidationQuery.data.affiliateName}` : ""}.` : "Código não encontrado. Confirme antes de continuar."}
                        </p>
                      )}
                    </div>

                    {user && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="usePoints" className="text-sm">Usar pontos</Label>
                          <Input
                            id="usePoints"
                            type="number"
                            min={0}
                            max={maxRedeemablePoints}
                            value={formData.usePoints || ""}
                            onChange={(e) => setFormData({ ...formData, usePoints: Math.min(Math.max(0, Number(e.target.value) || 0), maxRedeemablePoints) })}
                            placeholder={`Disponíveis: ${user.points || 0}`}
                            className="mt-1"
                          />
                          <p className="mt-1 text-xs text-black/55">1 ponto = 10 Kz de desconto. Disponíveis: {user.points || 0}.</p>
                        </div>
                        <div>
                          <Label htmlFor="useAffiliateBalance" className="text-sm">Usar saldo afiliado (Kz)</Label>
                          <Input
                            id="useAffiliateBalance"
                            type="number"
                            min={0}
                            max={(user.affiliateBalance || 0) / 100}
                            value={formData.useAffiliateBalance ? formData.useAffiliateBalance / 100 : ""}
                            onChange={(e) => setFormData({ ...formData, useAffiliateBalance: Math.min(Math.max(0, Math.round((Number(e.target.value) || 0) * 100)), user.affiliateBalance || 0) })}
                            placeholder={`Disponível: ${formatPrice(user.affiliateBalance || 0)}`}
                            className="mt-1"
                          />
                          <p className="mt-1 text-xs text-black/55">Saldo disponível: {formatPrice(user.affiliateBalance || 0)}.</p>
                        </div>
                      </div>
                    )}

                    {pointsDiscount > 0 && <p className="border-t border-black/10 pt-3 text-sm font-semibold text-green-700">Pontos aplicados: {formData.usePoints} ponto(s) = -{formatPrice(pointsDiscount)}</p>}
                    {affiliateBalanceDiscount > 0 && <p className="text-sm font-semibold text-violet-700">Saldo afiliado aplicado: -{formatPrice(affiliateBalanceDiscount)}</p>}
                    {totalDiscount > 0 && <p className="text-xs text-black/55">Total de benefícios aplicados: -{formatPrice(totalDiscount)}</p>}
                  </CardContent>
                </Card>

                {hasPhysicalProduct && (
                  <Card className="rounded-none border-black/15 bg-[#fbfaf6] text-[#171717] shadow-none">
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg">Informações de Entrega</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div>
                        <Label htmlFor="deliveryAddress" className="text-sm">Endereço de Entrega *</Label>
                        <Textarea id="deliveryAddress" required value={formData.deliveryAddress} onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })} placeholder="Endereço completo para entrega" rows={3} className="mt-1" />
                      </div>
                      <div>
                        <Label htmlFor="deliveryDate" className="text-sm">Data Preferida de Entrega</Label>
                        <Input id="deliveryDate" type="date" value={formData.deliveryDate} onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })} className="mt-1" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {ffDigitalItems.length > 0 && (
                  <Card className="rounded-none border-[#f5b721] bg-[#fff8e6] text-[#171717] shadow-none">
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">Verificação de ID - Free Fire</CardTitle>
                      <p className="mt-2 text-xs leading-5 text-black/60">Para produtos Free Fire, o ID é obrigatório e é verificado antes de concluir o pedido. O nickname é opcional. Não precisamos da sua senha.</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {hasMultipleFFItems && ffSameIdForAll === null && (
                        <div className="p-4 bg-white rounded-lg border space-y-3">
                          <p className="text-sm font-medium">As unidades deste pedido são para a mesma conta?</p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button type="button" variant="outline" className="flex-1 border-green-500 text-green-700" onClick={() => setFfSameIdForAll(true)}>Sim, mesmo ID</Button>
                            <Button type="button" variant="outline" className="flex-1 border-blue-500 text-blue-700" onClick={() => setFfSameIdForAll(false)}>Não, IDs diferentes</Button>
                          </div>
                        </div>
                      )}

                      {((hasMultipleFFItems && ffSameIdForAll === true) || (!hasMultipleFFItems)) && (
                        <div className="space-y-3">
                          <Label className="text-sm">ID do Free Fire (obrigatório)</Label>
                          <div className="flex gap-2">
                            <div className="relative flex-1 flex gap-2">
                              <Input 
                                value={ffSharedId} 
                                onChange={(e) => { setFfSharedId(e.target.value); setFfSharedVerified(false); }} 
                                placeholder="Ex: 10228493840" 
                                disabled={ffSharedVerified}
                                className="pr-10"
                              />
                              {user && !ffSharedVerified && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="outline" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-3 text-xs gap-1">
                                      <History className="h-3 w-3" />
                                      Meus IDs
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-[200px]">
                                    {profileGameDataQuery.data && profileGameDataQuery.data.filter(g => g.gameType === "Free Fire").length > 0 && (
                                      <>
                                        <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">Do Perfil</p>
                                        {profileGameDataQuery.data.filter(g => g.gameType === "Free Fire").map((profile) => (
                                          <DropdownMenuItem 
                                            key={`profile-${profile.id}`} 
                                            onClick={() => {
                                              setFfSharedId(profile.gameId);
                                              setFfSharedNickname(profile.gameNickname || "");
                                              setFfSharedVerified(true);
                                              const updated = { ...gameDataByCartItem };
                                              ffUnits.forEach((unit) => {
                                                updated[unit.unitKey] = { playerId: profile.gameId, playerNickname: profile.gameNickname || "" };
                                              });
                                              setGameDataByCartItem(updated);
                                              const verifiedMap = { ...ffVerified };
                                              ffUnits.forEach((unit) => { verifiedMap[unit.unitKey] = true; });
                                              setFfVerified(verifiedMap);
                                            }}
                                          >
                                            <div className="flex flex-col">
                                              <span className="font-medium">{profile.gameId}</span>
                                              {profile.gameNickname && <span className="text-xs text-muted-foreground">{profile.gameNickname} (Perfil)</span>}
                                            </div>
                                          </DropdownMenuItem>
                                        ))}
                                        {savedFFIdsQuery.data && savedFFIdsQuery.data.length > 0 && <div className="my-1 border-t" />}
                                      </>
                                    )}
                                    {(profileGameDataQuery.data && profileGameDataQuery.data.filter(g => g.gameType === "Free Fire").length > 0) && savedFFIdsQuery.data && savedFFIdsQuery.data.length > 0 ? (
                                      <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">IDs Recentes</p>
                                    ) : !profileGameDataQuery.data || profileGameDataQuery.data.filter(g => g.gameType === "Free Fire").length === 0 ? (
                                      <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">Histórico</p>
                                    ) : null}
                                    {savedFFIdsQuery.data && savedFFIdsQuery.data.map((saved) => (
                                      <DropdownMenuItem 
                                        key={saved.id} 
                                        onClick={() => {
                                          setFfSharedId(saved.playerId);
                                          setFfSharedNickname(saved.playerNickname);
                                          setFfSharedVerified(true);
                                          const updated = { ...gameDataByCartItem };
                                          ffUnits.forEach((unit) => {
                                            updated[unit.unitKey] = { playerId: saved.playerId, playerNickname: saved.playerNickname };
                                          });
                                          setGameDataByCartItem(updated);
                                          const verifiedMap = { ...ffVerified };
                                          ffUnits.forEach((unit) => { verifiedMap[unit.unitKey] = true; });
                                          setFfVerified(verifiedMap);
                                        }}
                                      >
                                        <div className="flex flex-col">
                                          <span className="font-medium">{saved.playerId}</span>
                                          <span className="text-xs text-muted-foreground">{saved.playerNickname}</span>
                                        </div>
                                      </DropdownMenuItem>
                                    ))}
                                    {(!profileGameDataQuery.data || profileGameDataQuery.data.filter(g => g.gameType === "Free Fire").length === 0) && (!savedFFIdsQuery.data || savedFFIdsQuery.data.length === 0) && (
                                      <p className="text-xs px-2 py-2 text-muted-foreground text-center">Nenhum ID salvo ainda</p>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                            <Button 
                              type="button" 
                              disabled={ffVerifyingShared || ffSharedVerified} 
                              onClick={() => handleVerifyFF(ffSharedId)}
                            >
                              {ffVerifyingShared ? <Loader2 className="h-4 w-4 animate-spin" /> : ffSharedVerified ? "OK" : "Verificar"}
                            </Button>
                          </div>
                          {ffSharedVerified && (
                            <div className="space-y-2">
                              <div className="p-2 bg-green-50 border border-green-300 rounded text-sm flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                                <span className="text-green-700">Nick: <strong>{ffSharedNickname}</strong></span>
                              </div>
                              <Button type="button" variant="ghost" size="sm" className="text-xs text-muted-foreground w-full" onClick={() => { setFfSharedVerified(false); setFfSharedId(""); setFfSharedNickname(""); }}>Alterar ID</Button>
                            </div>
                          )}
                          {hasMultipleFFItems && ffSharedVerified && (
                            <Button type="button" variant="ghost" size="sm" className="text-xs w-full" onClick={() => { setFfSameIdForAll(null); setFfSharedId(""); setFfSharedNickname(""); setFfSharedVerified(false); }}>Usar IDs diferentes para cada unidade</Button>
                          )}
                        </div>
                      )}

                      {hasMultipleFFItems && ffSameIdForAll === false && ffUnits.map((unit) => {
                        const item = unit.item;
                        const unitData = gameDataByCartItem[unit.unitKey];
                        const isUnitVerified = Boolean(ffVerified[unit.unitKey]);
                        return (
                          <div key={unit.unitKey} className="space-y-2 rounded border bg-white p-3">
                            <p className="text-sm font-medium">{item.productName}{item.quantity > 1 ? ` — unidade ${unit.unitIndex + 1} de ${item.quantity}` : ""}</p>
                            <div className="flex gap-2">
                              <Input
                                value={unitData?.playerId || ""}
                                onChange={(e) => {
                                  setGameDataByCartItem((previous) => ({ ...previous, [unit.unitKey]: { playerId: e.target.value, playerNickname: "" } }));
                                  setFfVerified((previous) => ({ ...previous, [unit.unitKey]: false }));
                                }}
                                placeholder="ID desta unidade"
                                disabled={isUnitVerified}
                                aria-label={`ID do Free Fire — ${item.productName}, unidade ${unit.unitIndex + 1}`}
                              />
                              <Button type="button" disabled={ffVerifying[unit.unitKey] || isUnitVerified} onClick={() => handleVerifyFF(unitData?.playerId || "", unit.unitKey)}>{ffVerifying[unit.unitKey] ? <Loader2 className="h-4 w-4 animate-spin" /> : isUnitVerified ? "OK" : "Verificar"}</Button>
                            </div>
                            {isUnitVerified && unitData?.playerNickname && (
                              <div className="flex items-center gap-2 rounded border border-green-300 bg-green-50 p-2 text-sm">
                                <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-600" />
                                <span className="text-green-700">Nick: <strong>{unitData.playerNickname}</strong></span>
                              </div>
                            )}
                            {isUnitVerified && (
                              <Button type="button" variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={() => { setFfVerified((previous) => ({ ...previous, [unit.unitKey]: false })); setGameDataByCartItem((previous) => ({ ...previous, [unit.unitKey]: { playerId: "", playerNickname: "" } })); }}>Alterar ID desta unidade</Button>
                            )}
                          </div>
                        );
                      })}
                      {hasMultipleFFItems && ffSameIdForAll === false && (
                        <Button type="button" variant="ghost" size="sm" className="text-xs w-full" onClick={() => { setFfSameIdForAll(true); setFfSharedId(""); setFfSharedNickname(""); setFfSharedVerified(false); }}>Usar o mesmo ID para todas as unidades</Button>
                      )}
                    </CardContent>
                  </Card>
                )}

                {nonFFDigitalGameItems.map((item) => (
                  <Card key={item.cartItemId}>
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg">Dados do Jogo - {item.gameName}</CardTitle>
                      <p className="text-xs text-muted-foreground">O ID é {isFreeFire(item.gameName) || item.requiresPlayerId === 1 ? "obrigatório" : "opcional"}; o nickname é sempre opcional.</p>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
	                      <div>
	                        <Label className="text-sm">ID do Jogador {isFreeFire(item.gameName) || item.requiresPlayerId === 1 ? "*" : "(Opcional)"}</Label>
                          <div className="relative mt-1">
	                          <Input 
                              required={isFreeFire(item.gameName) || item.requiresPlayerId === 1}
                              value={gameDataByCartItem[item.cartItemId]?.playerId || ""} 
                              onChange={(e) => setGameDataByCartItem({ ...gameDataByCartItem, [item.cartItemId]: { ...gameDataByCartItem[item.cartItemId], playerId: e.target.value } })} 
                              placeholder="Digite o ID" 
                              className="pr-10"
                            />
                            {user && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button type="button" variant="outline" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-3 text-xs gap-1">
                                    <History className="h-3 w-3" />
                                    Meus IDs
                                  </Button>
                                </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-[200px]">
                                  {profileGameDataQuery.data && profileGameDataQuery.data.filter(g => g.gameType === item.gameName).length > 0 && (
                                    <>
                                      <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">Do Perfil</p>
                                      {profileGameDataQuery.data.filter(g => g.gameType === item.gameName).map((profile) => (
                                        <DropdownMenuItem 
                                          key={`profile-${profile.id}`} 
                                          onClick={() => {
                                            setGameDataByCartItem({ 
                                              ...gameDataByCartItem, 
                                              [item.cartItemId]: { 
                                                playerId: profile.gameId, 
                                                playerNickname: profile.gameNickname || "" 
                                              } 
                                            });
                                          }}
                                        >
                                          <div className="flex flex-col">
                                            <span className="font-medium">{profile.gameId}</span>
                                            {profile.gameNickname && <span className="text-xs text-muted-foreground">{profile.gameNickname} (Perfil)</span>}
                                          </div>
                                        </DropdownMenuItem>
                                      ))}
                                      {savedGameIdsQuery.data && savedGameIdsQuery.data.filter(g => g.gameType === item.gameName).length > 0 && <div className="my-1 border-t" />}
                                    </>
                                  )}
                                  {(profileGameDataQuery.data && profileGameDataQuery.data.filter(g => g.gameType === item.gameName).length > 0) && savedGameIdsQuery.data && savedGameIdsQuery.data.filter(g => g.gameType === item.gameName).length > 0 ? (
                                    <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">IDs Recentes ({item.gameName})</p>
                                  ) : !profileGameDataQuery.data || profileGameDataQuery.data.filter(g => g.gameType === item.gameName).length === 0 ? (
                                    <p className="text-[10px] font-bold px-2 py-1.5 text-muted-foreground uppercase">Histórico ({item.gameName})</p>
                                  ) : null}
                                  {savedGameIdsQuery.data && savedGameIdsQuery.data.filter(g => g.gameType === item.gameName).map((saved) => (
                                    <DropdownMenuItem 
                                      key={saved.id} 
                                      onClick={() => {
                                        setGameDataByCartItem({ 
                                          ...gameDataByCartItem, 
                                          [item.cartItemId]: { 
                                            playerId: saved.gameId, 
                                            playerNickname: saved.gameNickname || "" 
                                          } 
                                        });
                                      }}
                                    >
                                      <div className="flex flex-col">
                                        <span className="font-medium">{saved.gameId}</span>
                                        {saved.gameNickname && <span className="text-xs text-muted-foreground">{saved.gameNickname}</span>}
                                      </div>
                                    </DropdownMenuItem>
                                  ))}
                                  {(!profileGameDataQuery.data || profileGameDataQuery.data.filter(g => g.gameType === item.gameName).length === 0) && (!savedGameIdsQuery.data || savedGameIdsQuery.data.filter(g => g.gameType === item.gameName).length === 0) && (
                                    <p className="text-xs px-2 py-2 text-muted-foreground text-center">Nenhum ID salvo ainda</p>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
	                      </div>
                      <div>
                        <Label className="text-sm">Nickname (Opcional)</Label>
                        <Input value={gameDataByCartItem[item.cartItemId]?.playerNickname || ""} onChange={(e) => setGameDataByCartItem({ ...gameDataByCartItem, [item.cartItemId]: { ...gameDataByCartItem[item.cartItemId], playerNickname: e.target.value } })} placeholder="Digite o Nick" />
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Card className="rounded-none border-black/15 bg-[#fbfaf6] text-[#171717] shadow-none">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Método de Pagamento</CardTitle>
                    <p className="mt-2 text-xs leading-5 text-black/55">Escolha como pretende pagar. Ao continuar, o pedido será criado e verá a referência e as instruções específicas do método selecionado.</p>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup value={formData.paymentMethod} onValueChange={(value) => setFormData({ ...formData, paymentMethod: value as PaymentMethod })} className="space-y-2">
                      {Object.entries(PAYMENT_METHODS).map(([key, method]) => (
                        <div key={key} className="flex items-start space-x-3 border border-black/15 bg-white p-3 rounded-none transition-colors has-[[data-state=checked]]:border-[#ee3c2d] has-[[data-state=checked]]:bg-[#fff8e6]">
                          <RadioGroupItem value={key} id={key} className="mt-1" />
                          <Label htmlFor={key} className="flex-1 cursor-pointer">
                            <p className="font-medium">{method.name}</p>
                            <p className="mt-1 text-xs leading-5 text-muted-foreground">O pedido será criado primeiro; no passo seguinte mostramos os dados, a referência e como enviar o comprovativo.</p>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4 sm:space-y-6">
                <Card className="lg:sticky lg:top-28 rounded-none border-[#171717] bg-[#171717] text-white shadow-none">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Resumo do Pedido</CardTitle>
                    <div className="mt-3 flex items-center gap-2" aria-label="Imagens dos produtos selecionados">
                      <div className="flex -space-x-2">
                        {items.slice(0, 4).map((item) => item.productImage ? <img key={`side-${item.cartItemId}`} src={item.productImage} alt="" className="h-9 w-9 rounded-full border-2 border-[#171717] object-cover" loading="lazy" /> : <span key={`side-placeholder-${item.cartItemId}`} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#171717] bg-[#f5b721] text-black"><Gamepad2 className="h-4 w-4" /></span>)}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-[.1em] text-white/50">Produtos selecionados</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {items.map((item) => (
                        <div key={item.cartItemId} className="flex justify-between text-sm gap-2">
                          <span className="text-white/60 truncate flex-1 min-w-0">{item.productName} x{item.quantity}</span>
                          <span className="flex-shrink-0 font-medium">{formatPrice(item.productPrice * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                    {totalShippingCost > 0 && (
                      <div className="flex justify-between text-sm border-t border-white/15 pt-3">
                        <span className="text-white/60">Frete</span>
                        <span>{formatPrice(totalShippingCost)}</span>
                      </div>
                    )}
                    <div className="border-t border-white/15 pt-4">
                          <div className="flex justify-between text-sm text-white/60">
                            <span>Subtotal</span>
                            <span>{formatPrice(orderSubtotal)}</span>
                          </div>
                          {pointsDiscount > 0 && <div className="mt-2 flex justify-between text-sm text-green-300"><span>Pontos ({formData.usePoints})</span><span>- {formatPrice(pointsDiscount)}</span></div>}
                          {affiliateBalanceDiscount > 0 && <div className="mt-2 flex justify-between text-sm text-violet-300"><span>Saldo afiliado</span><span>- {formatPrice(affiliateBalanceDiscount)}</span></div>}
                          <div className="mt-2 flex justify-between font-bold text-base sm:text-lg">
                            <span>Total</span>
                            <span className="font-display text-3xl tracking-[-.03em] text-[#f5b721]">{formatPrice(payableTotal)}</span>
                          </div>
                    </div>
                    {payableTotal === 0 ? <div className="rounded border border-green-400/30 bg-green-950/40 p-3 text-xs leading-5 text-green-100"><strong>Pedido coberto integralmente.</strong> Os pontos e/ou o saldo de afiliado cobrem o total. Não será necessário enviar pagamento ou comprovativo.</div> : <div className="rounded border border-white/15 bg-white/5 p-3 text-xs leading-5 text-white/65">Ao continuar, criamos o pedido e mostramos as instruções de pagamento. O pagamento não é efetuado nesta tela.</div>}
                    <Button type="submit" size="lg" className="md-gold-button h-14 w-full rounded-none text-[10px] font-black uppercase tracking-[.14em]" disabled={isSubmitting}>
                      {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      {isSubmitting ? "Criando pedido..." : payableTotal === 0 ? "Criar pedido já pago" : "Criar pedido e ver instruções"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </div>
      </main>
      <Footer />

    </div>
  );
}
