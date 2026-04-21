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
          // Regular digital game validation
          if (!gameData || !gameData.playerId) {
            toast.error(`Por favor, preencha o ID do jogador para ${item.gameName}`);
            setIsSubmitting(false);
            return;
          }
        }
      }
      
      let proofUrl: string | undefined;

      if (proofFile) {
        try {
          const reader = new FileReader();
          const fileDataPromise = new Promise<string>((resolve, reject) => {
            reader.onloadend = () => {
              const base64 = (reader.result as string).split(',')[1];
              resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(proofFile);
          });
          
          const fileData = await fileDataPromise;
          const uploadResult = await uploadProofMutation.mutateAsync({
            orderNumber: `MD${Date.now()}${Math.floor(Math.random() * 1000)}`,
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

      // Limpa o carrinho IMEDIATAMENTE após o sucesso da mutação no servidor
      // Isso evita que o estado do carrinho persista e cause itens fantasmas em pedidos futuros
      clearCart();

      try {
        const paymentDetails = PAYMENT_METHODS[formData.paymentMethod];
        
        await fetch('https://mdrecargas.app.n8n.cloud/webhook/pedido', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: result.orderNumber,
            customerName: formData.customerName,
            customerEmail: formData.customerEmail || "N/A",
            customerPhone: formData.customerPhone,
            paymentMethod: formData.paymentMethod,
            paymentMethodLabel: paymentDetails?.name || formData.paymentMethod,
            paymentBankDetails: {
              number: (paymentDetails as any)?.number || undefined,
              holder: (paymentDetails as any)?.holder || undefined,
              description: (paymentDetails as any)?.description || undefined
            },
            notes: formData.notes || undefined,
            totalAmount: totalAmount + totalShippingCost - (formData.usePoints * 100),
            pointsUsed: formData.usePoints,
            affiliateBalanceUsed: formData.useAffiliateBalance,
            affiliateCode: formData.affiliateCode || undefined,
            deliveryAddress: hasPhysicalProduct ? formData.deliveryAddress : undefined,
            deliveryDate: hasPhysicalProduct ? formData.deliveryDate : undefined,
            proofUrl: proofUrl || undefined,
            items: orderItems.map(item => ({
              productId: item.productId,
              productName: item.productName,
              gameName: item.gameName,
              playerId: item.playerId,
              playerNickname: item.playerNickname,
              quantity: item.quantity,
              productPrice: item.productPrice,
            })),
            timestamp: new Date().toISOString()
          }),
        });
      } catch (err) {
        console.error('Erro ao enviar pedido para webhook n8n:', err);
      }

      const paymentInfo = PAYMENT_METHODS[formData.paymentMethod];
      let message = `*Novo Pedido - Morásio Digital*\n` +
        `*Número do Pedido:* ${result.orderNumber}\n\n` +
        `*Cliente:* ${formData.customerName}\n` +
        `*Telefone:* ${formData.customerPhone}\n` +
        `*Email:* ${formData.customerEmail || "N/A"}\n\n` +
        `*Itens do Pedido:*\n`;

      const itemsForMessage = [...items];
      const gameDataForMessage = { ...gameDataByCartItem };

      itemsForMessage.forEach((item) => {
        const gameData = gameDataForMessage[item.cartItemId];
        message += `\n• ${item.gameName}\n` +
          `  Produto: ${item.productName}\n` +
          `  Quantidade: ${item.quantity}\n` +
          `  ID do Jogador: ${gameData?.playerId || "N/A"}\n` +
          `  Nickname: ${gameData?.playerNickname || "N/A"}\n` +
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
      
            // Limpar o sessionStorage para garantir que não haja dados de jogo persistentes
      sessionStorage.removeItem('checkoutGameData');
      clearCart();

      // Mostra o modal do WhatsApp primeiro. O redirecionamento para o acompanhamento
      // acontecerá quando o usuário fechar o modal ou após o redirecionamento automático.
      setShowRedirectModal(true);

      toast.success("Pedido criado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao criar pedido:", error);
      toast.error(error.message || "Erro ao processar pedido. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Non-FF digital game items (need regular ID input)
  const nonFFDigitalGameItems = items.filter(item => item.productSubtype === 'digital_game' && !isFreeFire(item.gameName));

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
                          placeholder="+244 9XX XXX XXX"
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="customerEmail" className="text-sm">Email (opcional)</Label>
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

                {/* Physical Product Delivery */}
                {hasPhysicalProduct && (
                  <Card>
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg">Informações de Entrega</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div>
                        <Label htmlFor="deliveryAddress" className="text-sm">Endereço de Entrega *</Label>
                        <Textarea
                          id="deliveryAddress"
                          required
                          value={formData.deliveryAddress}
                          onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                          placeholder="Endereço completo para entrega"
                          rows={3}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="deliveryDate" className="text-sm">Data Preferida de Entrega</Label>
                        <Input
                          id="deliveryDate"
                          type="date"
                          value={formData.deliveryDate}
                          onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ========== FREE FIRE ID VERIFICATION SECTION ========== */}
                {ffDigitalItems.length > 0 && (
                  <Card className="border-orange-300 bg-orange-50/50">
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                        <img 
                          src="/games/free-fire.jpg" 
                          alt="Free Fire" 
                          className="w-6 h-6 rounded object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        Verificação de ID - Free Fire
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Info alert */}
                      <div className="p-3 bg-orange-100 border border-orange-300 rounded-md flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-orange-800">
                          Para produtos do Free Fire, é necessário verificar seu ID antes de prosseguir com a compra.
                        </p>
                      </div>

                      {/* If multiple FF items, ask same ID or different */}
                      {hasMultipleFFItems && ffSameIdForAll === null && (
                        <div className="p-4 bg-white rounded-lg border space-y-3">
                          <p className="text-sm font-medium">
                            Você tem {ffDigitalItems.length} produtos do Free Fire. Os produtos são para a mesma conta?
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              className="flex-1 border-green-500 text-green-700 hover:bg-green-50"
                              onClick={() => setFfSameIdForAll(true)}
                            >
                              ✅ Sim, mesmo ID para todos
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              className="flex-1 border-blue-500 text-blue-700 hover:bg-blue-50"
                              onClick={() => setFfSameIdForAll(false)}
                            >
                              🔀 Não, IDs diferentes
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Saved IDs Selection */}
                      {user && savedFFIdsQuery.data && savedFFIdsQuery.data.length > 0 && (
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-medium">IDs Salvos Anteriormente</Label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-xs"
                              onClick={() => setShowSavedIds(!showSavedIds)}
                            >
                              {showSavedIds ? "Ocultar" : "Mostrar"} ({savedFFIdsQuery.data.length})
                            </Button>
                          </div>
                          
                          {showSavedIds && (
                            <div className="space-y-2">
                              {savedFFIdsQuery.data.map((savedId) => (
                                <div key={savedId.id} className="flex items-center justify-between p-2 bg-white rounded border">
                                  <div className="flex-1">
                                    <p className="text-sm font-medium">{savedId.playerNickname}</p>
                                    <p className="text-xs text-muted-foreground">ID: {savedId.playerId}</p>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="text-xs"
                                      onClick={() => {
                                        if (hasMultipleFFItems) {
                                          setFfSharedId(savedId.playerId);
                                          setFfSharedNickname(savedId.playerNickname);
                                          setFfSharedVerified(true);
                                          const updated = { ...gameDataByCartItem };
                                          ffDigitalItems.forEach(item => {
                                            updated[item.cartItemId] = { playerId: savedId.playerId, playerNickname: savedId.playerNickname };
                                          });
                                          setGameDataByCartItem(updated);
                                          const verifiedMap = { ...ffVerified };
                                          ffDigitalItems.forEach(item => { verifiedMap[item.cartItemId] = true; });
                                          setFfVerified(verifiedMap);
                                          toast.success("ID selecionado!");
                                        } else {
                                          const cid = ffDigitalItems[0].cartItemId;
                                          setGameDataByCartItem(prev => ({
                                            ...prev,
                                            [cid]: { playerId: savedId.playerId, playerNickname: savedId.playerNickname }
                                          }));
                                          setFfVerified(prev => ({ ...prev, [cid]: true }));
                                          toast.success("ID selecionado!");
                                        }
                                      }}
                                    >
                                      Usar
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                      disabled={removeFFIdMutation.isPending}
                                      onClick={async () => {
                                        try {
                                          await removeFFIdMutation.mutateAsync(savedId.id);
                                          await savedFFIdsQuery.refetch();
                                          toast.success("ID removido!");
                                        } catch (error: any) {
                                          toast.error(error.message || "Erro ao remover ID");
                                        }
                                      }}
                                    >
                                      {removeFFIdMutation.isPending ? "..." : "Remover"}
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* SHARED ID MODE: single verification for all FF items */}
                      {((hasMultipleFFItems && ffSameIdForAll === true) || (!hasMultipleFFItems)) && (
                        <div className="p-4 bg-white rounded-lg border space-y-3">
                          <div className="flex flex-wrap gap-1 mb-2">
                            {ffDigitalItems.map(item => (
                              <span key={item.cartItemId} className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">
                                {item.productName} (x{item.quantity})
                              </span>
                            ))}
                          </div>
                          <div>
                            <Label className="text-sm">ID do Free Fire *</Label>
                            <div className="flex gap-2 mt-1">
                              <Input
                                value={hasMultipleFFItems ? ffSharedId : (gameDataByCartItem[ffDigitalItems[0]?.cartItemId]?.playerId || "")}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (hasMultipleFFItems) {
                                    setFfSharedId(val);
                                    setFfSharedVerified(false);
                                    setFfSharedNickname("");
                                  } else {
                                    const cid = ffDigitalItems[0].cartItemId;
                                    setGameDataByCartItem(prev => ({
                                      ...prev,
                                      [cid]: { playerId: val, playerNickname: "" }
                                    }));
                                    setFfVerified(prev => ({ ...prev, [cid]: false }));
                                  }
                                }}
                                placeholder="Ex: 10228493840"
                                className="flex-1"
                                disabled={hasMultipleFFItems ? ffSharedVerified : ffVerified[ffDigitalItems[0]?.cartItemId]}
                              />
                              <Button
                                type="button"
                                variant={
                                  (hasMultipleFFItems ? ffSharedVerified : ffVerified[ffDigitalItems[0]?.cartItemId])
                                    ? "default" : "outline"
                                }
                                className={
                                  (hasMultipleFFItems ? ffSharedVerified : ffVerified[ffDigitalItems[0]?.cartItemId])
                                    ? "bg-green-600 hover:bg-green-700" : ""
                                }
                                disabled={
                                  (hasMultipleFFItems ? ffVerifyingShared : ffVerifying[ffDigitalItems[0]?.cartItemId]) ||
                                  (hasMultipleFFItems ? ffSharedVerified : ffVerified[ffDigitalItems[0]?.cartItemId])
                                }
                                onClick={() => {
                                  const uid = hasMultipleFFItems 
                                    ? ffSharedId 
                                    : gameDataByCartItem[ffDigitalItems[0]?.cartItemId]?.playerId || "";
                                  handleVerifyFF(uid, hasMultipleFFItems ? undefined : ffDigitalItems[0].cartItemId);
                                }}
                              >
                                {(hasMultipleFFItems ? ffVerifyingShared : ffVerifying[ffDigitalItems[0]?.cartItemId]) ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (hasMultipleFFItems ? ffSharedVerified : ffVerified[ffDigitalItems[0]?.cartItemId]) ? (
                                  <>
                                    <CheckCircle2 className="h-4 w-4 mr-1" />
                                    <span className="hidden sm:inline">Verificado</span>
                                  </>
                                ) : (
                                  "Verificar"
                                )}
                              </Button>
                            </div>
                          </div>

                          {/* Show verified nickname */}
                          {((hasMultipleFFItems && ffSharedVerified) || (!hasMultipleFFItems && ffVerified[ffDigitalItems[0]?.cartItemId])) && (
                            <div className="p-3 bg-green-50 border border-green-300 rounded-md flex items-center gap-2">
                              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                              <div>
                                <p className="text-sm font-medium text-green-800">Conta verificada!</p>
                                <p className="text-sm text-green-700">
                                  Nickname: <strong>
                                    {hasMultipleFFItems 
                                      ? ffSharedNickname 
                                      : gameDataByCartItem[ffDigitalItems[0]?.cartItemId]?.playerNickname}
                                  </strong>
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Button to change ID after verification */}
                          {((hasMultipleFFItems && ffSharedVerified) || (!hasMultipleFFItems && ffVerified[ffDigitalItems[0]?.cartItemId])) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-xs text-muted-foreground"
                              onClick={() => {
                                if (hasMultipleFFItems) {
                                  setFfSharedVerified(false);
                                  setFfSharedNickname("");
                                  setFfSharedId("");
                                  const verifiedMap = { ...ffVerified };
                                  ffDigitalItems.forEach(item => { verifiedMap[item.cartItemId] = false; });
                                  setFfVerified(verifiedMap);
                                } else {
                                  const cid = ffDigitalItems[0].cartItemId;
                                  setFfVerified(prev => ({ ...prev, [cid]: false }));
                                  setGameDataByCartItem(prev => ({
                                    ...prev,
                                    [cid]: { playerId: "", playerNickname: "" }
                                  }));
                                }
                              }}
                            >
                              Alterar ID
                            </Button>
                          )}
                        </div>
                      )}

                      {/* SEPARATE ID MODE: individual verification for each FF item */}
                      {hasMultipleFFItems && ffSameIdForAll === false && (
                        <div className="space-y-3">
                          {ffDigitalItems.map((item) => {
                            const gameData = gameDataByCartItem[item.cartItemId] || { playerId: "", playerNickname: "" };
                            const verified = ffVerified[item.cartItemId];
                            const verifying = ffVerifying[item.cartItemId];
                            
                            return (
                              <div key={item.cartItemId} className="p-4 bg-white rounded-lg border space-y-3">
                                <p className="text-sm font-medium">
                                  {item.productName} <span className="text-xs text-muted-foreground">(x{item.quantity})</span>
                                </p>
                                <div>
                                  <Label className="text-sm">ID do Free Fire *</Label>
                                  <div className="flex gap-2 mt-1">
                                    <Input
                                      value={gameData.playerId}
                                      onChange={(e) => {
                                        setGameDataByCartItem(prev => ({
                                          ...prev,
                                          [item.cartItemId]: { playerId: e.target.value, playerNickname: "" }
                                        }));
                                        setFfVerified(prev => ({ ...prev, [item.cartItemId]: false }));
                                      }}
                                      placeholder="Ex: 10228493840"
                                      className="flex-1"
                                      disabled={verified}
                                    />
                                    <Button
                                      type="button"
                                      variant={verified ? "default" : "outline"}
                                      className={verified ? "bg-green-600 hover:bg-green-700" : ""}
                                      disabled={verifying || verified}
                                      onClick={() => handleVerifyFF(gameData.playerId, item.cartItemId)}
                                    >
                                      {verifying ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : verified ? (
                                        <>
                                          <CheckCircle2 className="h-4 w-4 mr-1" />
                                          <span className="hidden sm:inline">OK</span>
                                        </>
                                      ) : (
                                        "Verificar"
                                      )}
                                    </Button>
                                  </div>
                                </div>
                                {verified && gameData.playerNickname && (
                                  <div className="p-2 bg-green-50 border border-green-300 rounded text-sm flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                                    <span className="text-green-700">Nickname: <strong>{gameData.playerNickname}</strong></span>
                                  </div>
                                )}
                                {verified && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-xs text-muted-foreground"
                                    onClick={() => {
                                      setFfVerified(prev => ({ ...prev, [item.cartItemId]: false }));
                                      setGameDataByCartItem(prev => ({
                                        ...prev,
                                        [item.cartItemId]: { playerId: "", playerNickname: "" }
                                      }));
                                    }}
                                  >
                                    Alterar ID
                                  </Button>
                                )}
                              </div>
                            );
                          })}

                          {/* Button to switch to same ID mode */}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-xs w-full"
                            onClick={() => {
                              setFfSameIdForAll(null);
                              setFfSharedId("");
                              setFfSharedNickname("");
                              setFfSharedVerified(false);
                            }}
                          >
                            ← Voltar a escolher
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Non-FF Digital Game Items - regular ID input */}
                {nonFFDigitalGameItems.map((item) => {
                  const gameData = gameDataByCartItem[item.cartItemId] || { playerId: "", playerNickname: "" };
                  return (
                    <Card key={item.cartItemId}>
                      <CardHeader className="pb-2 sm:pb-4">
                        <CardTitle className="text-base sm:text-lg">Informações do Jogo - {item.gameName}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 sm:space-y-4">
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                          <p className="text-sm text-blue-800">
                            {item.productName} (Quantidade: {item.quantity})
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <Label htmlFor={`playerId-${item.cartItemId}`} className="text-sm">ID do Jogador *</Label>
                            <Input
                              id={`playerId-${item.cartItemId}`}
                              required
                              value={gameData.playerId}
                              onChange={(e) => setGameDataByCartItem({
                                ...gameDataByCartItem,
                                [item.cartItemId]: { ...gameData, playerId: e.target.value }
                              })}
                              placeholder="Digite seu ID no jogo"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor={`playerNickname-${item.cartItemId}`} className="text-sm">Nickname (opcional)</Label>
                            <Input
                              id={`playerNickname-${item.cartItemId}`}
                              value={gameData.playerNickname}
                              onChange={(e) => setGameDataByCartItem({
                                ...gameDataByCartItem,
                                [item.cartItemId]: { ...gameData, playerNickname: e.target.value }
                              })}
                              placeholder="Seu nome no jogo"
                              className="mt-1"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                {/* Digital Other info */}
                {items.some(item => item.productSubtype === 'digital_other') && (
                  <Card>
                    <CardHeader className="pb-2 sm:pb-4">
                      <CardTitle className="text-base sm:text-lg">Informações de Entrega Digital</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                        <p className="text-sm text-blue-800">
                          Os produtos digitais (PDF, eBook, Curso, etc.) serão enviados para o email e WhatsApp informados acima.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Affiliate System */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Convite e Descontos</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div>
                      <Label htmlFor="affiliateCode" className="text-sm">Código de Convite (Opcional)</Label>
                      <Input
                        id="affiliateCode"
                        placeholder="Ex: MDDELVIS11"
                        value={formData.affiliateCode}
                        onChange={(e) => setFormData({ ...formData, affiliateCode: e.target.value })}
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Se você foi convidado por alguém, insira o código aqui.
                      </p>
                    </div>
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
                      className="space-y-2 sm:space-y-3"
                    >
                      {PAYMENT_METHODS && Object.entries(PAYMENT_METHODS).map(([key, method]) => {
                        if (!method) return null;
                        return (
                          <div key={key} className="flex items-start space-x-3 space-y-0 rounded-md border p-3 sm:p-4">
                            <RadioGroupItem value={key} id={key} className="mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <Label htmlFor={key} className="font-medium cursor-pointer text-sm sm:text-base">
                                {method.name || key}
                              </Label>
                              {method && "number" in method && (
                                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 break-all">
                                  Número: {(method as any).number}
                                </p>
                              )}
                              {method && "holder" in method && (
                                <p className="text-xs sm:text-sm text-muted-foreground break-all">
                                  Titular: {(method as any).holder}
                                </p>
                              )}
                              {method && "description" in method && (
                                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                                  {(method as any).description}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </RadioGroup>
                  </CardContent>
                </Card>

                {/* Notes */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Observações (opcional)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      placeholder="Informações adicionais sobre o pedido..."
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                    />
                  </CardContent>
                </Card>

                {/* Proof Upload */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Comprovante de Pagamento (opcional)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Se já realizou o pagamento, envie uma imagem do comprovante para acelerar a confirmação.
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="proofFile" className="text-sm">Selecione a imagem do comprovante</Label>
                      <Input
                        id="proofFile"
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleProofFileChange}
                        className="cursor-pointer"
                      />
                      <p className="text-xs text-muted-foreground">
                        Formatos: JPG, PNG, GIF, PDF. Máximo: 5MB
                      </p>
                    </div>
                    {proofFile && (
                      <div className="mt-3">
                        <p className="text-sm font-medium mb-2">
                          Arquivo: {proofFile.name}
                        </p>
                        {proofPreview && (
                          <img
                            src={proofPreview}
                            alt="Preview do comprovante"
                            className="max-w-full sm:max-w-xs max-h-48 rounded-md border"
                          />
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary Sidebar */}
              <div>
                <Card className="sticky top-20 sm:top-24">
                  <CardHeader className="pb-2 sm:pb-4">
                    <CardTitle className="text-base sm:text-lg">Resumo do Pedido</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    {items && items.length > 0 ? items.map((item) => (
                      <div key={item.cartItemId || item.productId} className="flex justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.gameName} - Qtd: {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium text-sm whitespace-nowrap">{formatPrice(item.productPrice * item.quantity)}</p>
                      </div>
                    )) : (
                      <p className="text-sm text-muted-foreground text-center py-2">Nenhum item no carrinho</p>
                    )}
                    <div className="border-t pt-3 space-y-2">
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
          whatsappLink={getWhatsAppLink(whatsappMessage)}
          onClose={() => {
            setShowRedirectModal(false);
            setLocation(`/pedido/${createdOrderNumber}`);
          }}
        />
      )}
    </div>
  );
}
