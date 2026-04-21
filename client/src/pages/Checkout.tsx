import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart } from "@/contexts/CartContext";
import { formatPrice, PAYMENT_METHODS, getWhatsAppLink } from "@/const";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import WhatsAppRedirectModal from "@/components/WhatsAppRedirectModal";

type PaymentMethod = keyof typeof PAYMENT_METHODS;

// Helper: check if item is Free Fire category
function isFreeFire(gameName: string): boolean {
  const ffNames = ["free fire", "freefire", "ff", "garena free fire"];
  return ffNames.some(n => gameName.toLowerCase().includes(n));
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
    paymentMethod: "express" as PaymentMethod,
    notes: "",
    usePoints: 0,
    useAffiliateBalance: 0,
    affiliateCode: "",
    deliveryAddress: "",
    deliveryDate: "",
  });

  const [gameDataByCartItem, setGameDataByCartItem] = useState<Record<string, { playerId: string; playerNickname: string }>>(() => {
    // Inicializa o estado a partir do sessionStorage para evitar perda de dados em reloads.
    try {
      const saved = sessionStorage.getItem('checkoutGameData');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Error parsing gameData from sessionStorage", e);
      return {};
    }
  });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [showRedirectModal, setShowRedirectModal] = useState(false);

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

  // ========== FREE FIRE ID VERIFICATION STATE ==========
  const ffDigitalItems = items.filter(item => item.productSubtype === 'digital_game' && isFreeFire(item.gameName));
  const hasMultipleFFItems = ffDigitalItems.length > 1;
  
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
  
  // Query para listar IDs salvos
  const savedFFIdsQuery = trpc.freefire.listSavedIds.useQuery(undefined, {
    enabled: !!user,
    retry: false,
  });
  
  const [showSavedIds, setShowSavedIds] = useState(false);
  // ========== END FF STATE ==========

  const createBatchMutation = trpc.orders.createBatch.useMutation();
  const uploadProofMutation = trpc.orders.uploadProof.useMutation();

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        toast.error('Por favor, selecione uma imagem ou PDF valido');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('O arquivo deve ter no maximo 5MB');
        return;
      }
      setProofFile(file);
      if (isImage) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setProofPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setProofPreview(null);
      }
    }
  };
// A lógica de redirecionamento automático agora é gerenciada pelo WhatsAppRedirectModal
  // para evitar conflitos de timers e melhorar a experiência do usuário.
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
      const savedRef = localStorage.getItem("affiliate_code");
      if (savedRef) {
        setFormData(prev => ({ ...prev, affiliateCode: savedRef }));
      }
    } catch (e) {
      console.error("Erro ao acessar localStorage:", e);
    }
  }, [user]);

  // When ffSameIdForAll changes and shared ID is verified, propagate to all FF items
  useEffect(() => {
    if (ffSameIdForAll && ffSharedVerified && ffSharedId) {
      const updated = { ...gameDataByCartItem };
      ffDigitalItems.forEach(item => {
        updated[item.cartItemId] = { playerId: ffSharedId, playerNickname: ffSharedNickname };
      });
      setGameDataByCartItem(updated);
      const verifiedMap = { ...ffVerified };
      ffDigitalItems.forEach(item => { verifiedMap[item.cartItemId] = true; });
      setFfVerified(verifiedMap);
    }
  }, [ffSameIdForAll, ffSharedVerified, ffSharedId, ffSharedNickname]);

  if (items.length === 0 && !showRedirectModal) {
    setLocation("/carrinho");
    return null;
  }

  // ========== FREE FIRE VERIFICATION FUNCTIONS ==========
  const handleVerifyFF = async (uid: string, cartItemId?: string) => {
    if (!uid || uid.trim().length < 3) {
      toast.error("Por favor, insira um ID válido (mínimo 3 caracteres)");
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
        
        // Salvar o ID após verificação bem-sucedida (se usuário está logado)
        if (user) {
          try {
            await saveFFIdMutation.mutateAsync({
              playerId: uid.trim(),
              playerNickname: result.nickname,
            });
            // Recarregar a lista de IDs salvos
            await savedFFIdsQuery.refetch();
          } catch (saveError: any) {
            console.warn("Aviso ao salvar ID:", saveError);
            // Não interromper o fluxo se falhar ao salvar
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
          // Propagate to all FF items
          const updated = { ...gameDataByCartItem };
          ffDigitalItems.forEach(item => {
            updated[item.cartItemId] = { playerId: uid.trim(), playerNickname: result.nickname };
          });
          setGameDataByCartItem(updated);
          const verifiedMap = { ...ffVerified };
          ffDigitalItems.forEach(item => { verifiedMap[item.cartItemId] = true; });
          setFfVerified(verifiedMap);
        }
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao verificar ID do Free Fire");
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
  // ========== END FF VERIFICATION ==========

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate game data for digital_game items
      for (const item of items) {
        if (item.productSubtype !== 'digital_game') continue;
        const gameData = gameDataByCartItem[item.cartItemId];
        
        // Require FF verification
        if (isFreeFire(item.gameName)) {
          if (!ffVerified[item.cartItemId] || !gameData?.playerId) {
            toast.error(`Por favor, verifique o ID do Free Fire para ${item.productName}`);
            setIsSubmitting(false);
            return;
          }
          if (!gameData.playerNickname) {
            toast.error(`Nickname não encontrado para o ID do Free Fire em ${item.productName}. Verifique novamente.`);
            setIsSubmitting(false);
            return;
          }
        } else {
          // Regular digital game items
          if (!gameData?.playerId) {
            toast.error(`Por favor, insira o ID para ${item.productName}`);
            setIsSubmitting(false);
            return;
          }
        }
      }

      let proofUrl = "";
      if (proofFile) {
        try {
          const reader = new FileReader();
          const fileData = await new Promise<string>((resolve) => {
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(proofFile);
          });

          const uploadResult = await uploadProofMutation.mutateAsync({
            fileData,
            fileName: proofFile.name,
            mimeType: proofFile.type,
          });
          proofUrl = uploadResult.url;
        } catch (uploadError) {
          console.warn('Aviso ao fazer upload do comprovante:', uploadError);
        }
      }

      const orderItems = items
        .filter(item => item && item.productId && item.quantity > 0)
        .map(item => {
          const gameData = gameDataByCartItem[item.cartItemId];
          return {
            productId: item.productId,
            productName: item.productName,
            productPrice: item.productPrice,
            quantity: item.quantity,
            gameName: item.gameName,
            playerId: gameData?.playerId || "",
            playerNickname: gameData?.playerNickname || undefined,
          };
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
        totalAmount: totalAmount + totalShippingCost,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes || undefined,
        proofUrl: proofUrl,
        items: orderItems,
        usePoints: formData.usePoints,
        useAffiliateBalance: formData.useAffiliateBalance,
        affiliateCode: formData.affiliateCode || undefined,
        deliveryAddress: hasPhysicalProduct ? formData.deliveryAddress : undefined,
        deliveryDate: hasPhysicalProduct ? formData.deliveryDate : undefined,
      });

      const paymentInfo = PAYMENT_METHODS[formData.paymentMethod];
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

      const totalWithDiscount = totalAmount + totalShippingCost - (formData.usePoints * 100) - formData.useAffiliateBalance;
      
      message += `\n*Método de Pagamento:* ${paymentInfo?.name || formData.paymentMethod}\n`;
      if (formData.usePoints > 0) message += `*Pontos Utilizados:* ${formData.usePoints}\n`;
      if (formData.useAffiliateBalance > 0) message += `*Saldo Afiliado:* ${formatPrice(formData.useAffiliateBalance)}\n`;
      message += `*Total:* ${formatPrice(totalWithDiscount)}\n`;
      if (formData.notes) message += `\n*Observações:* ${formData.notes}\n`;
      if (hasPhysicalProduct && formData.deliveryAddress) message += `\n*Endereço:* ${formData.deliveryAddress}\n`;

      // Link de acompanhamento
      const trackingLink = `${window.location.origin}/pedido/${result.orderNumber}`;
      message += `\n🔗 *Acompanhe seu pedido:* ${trackingLink}`;

      setWhatsappMessage(message);
      setCreatedOrderNumber(result.orderNumber);
      
      // Limpar o sessionStorage e o carrinho IMEDIATAMENTE para evitar itens fantasmas em pedidos futuros
      sessionStorage.removeItem('checkoutGameData');
      clearCart();

      // SOLUÇÃO DEFINITIVA PARA WHATSAPP:
      // Tentamos abrir o WhatsApp imediatamente (ainda dentro do evento de clique do formulário)
      const whatsappUrl = getWhatsAppLink(message);
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");

      // Mostra o modal de backup
      setShowRedirectModal(true);

      toast.success("Pedido criado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao criar pedido:", error);
      toast.error(error.message || "Erro ao processar pedido. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-4 sm:py-8">
        <div className="container px-4 sm:px-6">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-4 sm:mb-8">Finalizar Compra</h1>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
              <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                
                {/* Customer Information */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Informações do Cliente</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <Label htmlFor="customerName" className="text-sm">Nome Completo *</Label>
                        <Input
                          id="customerName"
                          required
                          value={formData.customerName}
                          onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                          placeholder="Seu nome completo"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="customerPhone" className="text-sm">Telefone/WhatsApp *</Label>
                        <Input
                          id="customerPhone"
                          required
                          value={formData.customerPhone}
                          onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                          placeholder="Ex: 923000000"
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="customerEmail" className="text-sm">E-mail (Opcional)</Label>
                      <Input
                        id="customerEmail"
                        type="email"
                        value={formData.customerEmail}
                        onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                        placeholder="seu@email.com"
                        className="mt-1"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Game Data for each item */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Dados da Recarga</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 sm:space-y-6">
                    {items.map((item) => (
                      <div key={item.cartItemId} className="p-3 sm:p-4 border rounded-lg bg-muted/30">
                        <div className="flex justify-between items-start mb-3 sm:mb-4">
                          <div>
                            <h3 className="font-bold text-sm sm:text-base">{item.gameName}</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground">{item.productName}</p>
                          </div>
                          <span className="text-xs sm:text-sm font-bold text-primary">{formatPrice(item.productPrice)}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <Label htmlFor={`id-${item.cartItemId}`} className="text-xs sm:text-sm">ID do Jogador *</Label>
                            <Input
                              id={`id-${item.cartItemId}`}
                              required
                              value={gameDataByCartItem[item.cartItemId]?.playerId || ""}
                              onChange={(e) => setGameDataByCartItem({
                                ...gameDataByCartItem,
                                [item.cartItemId]: { 
                                  ...gameDataByCartItem[item.cartItemId], 
                                  playerId: e.target.value 
                                }
                              })}
                              placeholder="Digite o ID"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor={`nick-${item.cartItemId}`} className="text-xs sm:text-sm">Nickname (Opcional)</Label>
                            <Input
                              id={`nick-${item.cartItemId}`}
                              value={gameDataByCartItem[item.cartItemId]?.playerNickname || ""}
                              onChange={(e) => setGameDataByCartItem({
                                ...gameDataByCartItem,
                                [item.cartItemId]: { 
                                  ...gameDataByCartItem[item.cartItemId], 
                                  playerNickname: e.target.value 
                                }
                              })}
                              placeholder="Digite o Nick"
                              className="mt-1"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Payment Method */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Método de Pagamento</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup
                      value={formData.paymentMethod}
                      onValueChange={(value) => setFormData({ ...formData, paymentMethod: value as PaymentMethod })}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
                    >
                      {Object.entries(PAYMENT_METHODS).map(([key, method]) => (
                        <div key={key}>
                          <RadioGroupItem
                            value={key}
                            id={key}
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor={key}
                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-3 sm:p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                          >
                            <span className="text-sm sm:text-base font-semibold">{method.name}</span>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <div className="space-y-4 sm:space-y-6">
                <Card className="sticky top-4 sm:top-8">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Resumo do Pedido</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div key={item.cartItemId} className="flex justify-between text-xs sm:text-sm">
                          <span className="text-muted-foreground truncate mr-2">{item.productName} x{item.quantity}</span>
                          <span className="flex-shrink-0">{formatPrice(item.productPrice * item.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>{formatPrice(totalAmount)}</span>
                      </div>
                      {hasPhysicalProduct && totalShippingCost > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Frete</span>
                          <span>{formatPrice(totalShippingCost)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-base sm:text-lg pt-2 border-t">
                        <span>Total</span>
                        <span className="text-primary">{formatPrice(totalAmount + totalShippingCost)}</span>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full gap-2 mt-2"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processando...
                        </>
                      ) : (
                        "Confirmar Pedido"
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
      {showRedirectModal && (
        <WhatsAppRedirectModal
          orderNumber={createdOrderNumber}
          whatsappMessage={whatsappMessage}
          onClose={() => setShowRedirectModal(false)}
        />
      )}
    </div>
  );
}
