import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "..//components/Header";
import Footer from "..//components/Footer";
import { Button } from "..//components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "..//components/ui/card";
import { Input } from "..//components/ui/input";
import { Label } from "..//components/ui/label";
import { Textarea } from "..//components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "..//components/ui/radio-group";
import { useCart } from "..//contexts/CartContext";
import { formatPrice, PAYMENT_METHODS, getWhatsAppLink } from "..//const";
import { trpc } from "..//lib/trpc";
import { useAuth } from "..//_core/hooks/useAuth";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import WhatsAppRedirectModal from "..//components/WhatsAppRedirectModal";

type PaymentMethod = keyof typeof PAYMENT_METHODS;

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
    usePoints: 0, // Novo campo para resgate de pontos
    useAffiliateBalance: 0, // Novo campo para usar saldo de afiliado
    affiliateCode: "", // Novo campo para código de afiliado
    deliveryAddress: "",
    deliveryDate: "",
  });

  const [gameDataByProduct, setGameDataByProduct] = useState<Record<number, { playerId: string; playerNickname: string }>>({});
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [showRedirectModal, setShowRedirectModal] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");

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

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        customerName: prev.customerName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "",
        customerEmail: prev.customerEmail || user.email || "",
        customerPhone: prev.customerPhone || user.phone || "",
      }));
    }
    // Preencher código de afiliado do localStorage
    try {
      const savedRef = localStorage.getItem("affiliate_code");
      if (savedRef) {
        setFormData(prev => ({ ...prev, affiliateCode: savedRef }));
      }
    } catch (e) {
      console.error("Erro ao acessar localStorage:", e);
    }
  }, [user]);

  if (items.length === 0 && !showRedirectModal) {
    setLocation("/carrinho");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      for (const item of items) {
        const gameData = gameDataByProduct[item.productId];
        if (!gameData || !gameData.playerId) {
          toast.error(`Por favor, preencha o ID do jogador para ${item.gameName}`);
          setIsSubmitting(false);
          return;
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

      // Preparar itens para o pedido em lote
      const orderItems = items.map(item => {
        const gameData = gameDataByProduct[item.productId];
        return {
          productId: item.productId,
          productName: item.productName,
          productPrice: item.productPrice,
          quantity: item.quantity,
          gameName: item.gameName,
          playerId: gameData.playerId,
          playerNickname: gameData.playerNickname || undefined,
        };
      });

      // Criar pedido único com todos os itens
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
      try {
        // Obter detalhes do método de pagamento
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
        console.log('Pedido enviado para webhook n8n com sucesso!');
      } catch (err) {
        console.error('Erro ao enviar pedido para webhook n8n:', err);
      }

      const orderNumberDisplay = result.orderNumber;

      // Preparar mensagem do WhatsApp ANTES de limpar o carrinho
      const paymentInfo = PAYMENT_METHODS[formData.paymentMethod];
      let message = `*Novo Pedido - Morásio Digital*\n` +
        `*Número do Pedido:* ${result.orderNumber}\n\n` +
        `*Cliente:* ${formData.customerName}\n` +
        `*Telefone:* ${formData.customerPhone}\n` +
        `*Email:* ${formData.customerEmail || "N/A"}\n\n` +
        `*Itens do Pedido:*\n`;

      // Criamos uma cópia local dos itens e dados dos jogos para garantir que a mensagem seja gerada corretamente
      // mesmo se o estado global mudar.
      const itemsForMessage = [...items];
      const gameDataForMessage = { ...gameDataByProduct };

      itemsForMessage.forEach((item) => {
        const gameData = gameDataForMessage[item.productId];
        message += `\n• ${item.gameName}\n` +
          `  Produto: ${item.productName}\n` +
          `  Quantidade: ${item.quantity}\n` +
          `  ID do Jogador: ${gameData?.playerId || "N/A"}\n` +
          `  Nickname: ${gameData?.playerNickname || "N/A"}\n` +
          `  Valor: ${formatPrice(item.productPrice * item.quantity)}\n`;
      });

      const totalWithDiscounts = totalAmount + totalShippingCost - (formData.usePoints * 100) - formData.useAffiliateBalance;
      message += `\n*Valor Total:* ${formatPrice(totalWithDiscounts)}\n` +
        `*Método de Pagamento:* ${paymentInfo.name}\n` +
        `${"number" in paymentInfo ? `*Número:* ${paymentInfo.number}\n` : ""}` +
        `${formData.affiliateCode ? `*Código de Convite:* ${formData.affiliateCode}\n` : ""}` +
        `${formData.notes ? `\n*Observações:* ${formData.notes}` : ""}`;

      // Salvar dados e mostrar modal
      setWhatsappMessage(message);
      setCreatedOrderNumber(result.orderNumber);
      setShowRedirectModal(true);
      
      // Limpar o carrinho e outros estados APÓS configurar o modal
      clearCart();
      setProofFile(null);
      setProofPreview(null);
      setGameDataByProduct({});
    } catch (error) {
      console.error("Erro detalhado ao criar pedido:", error);
      toast.error("Erro ao criar pedido", {
        description: error instanceof Error ? error.message : "Por favor, tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedirect = () => {
    // Usamos window.location.href em vez de window.open para evitar bloqueio de pop-ups
    // e garantir que o redirecionamento ocorra mesmo após o delay do modal.
    window.location.href = getWhatsAppLink(whatsappMessage);
    setShowRedirectModal(false);
    // Nota: O setLocation pode não ser executado se a página mudar imediatamente,
    // mas o usuário já terá os dados do pedido no WhatsApp.
    setLocation(`/acompanhar-pedido?orderNumber=${createdOrderNumber}`);
  };

  const handleCancelRedirect = () => {
    setShowRedirectModal(false);
    setLocation(`/acompanhar-pedido?orderNumber=${createdOrderNumber}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-12">
        <div className="container max-w-4xl">
          <h1 className="text-4xl font-bold mb-8">Finalizar Compra</h1>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle>Informações do Cliente</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="customerName">Nome Completo *</Label>
                    <Input
                      id="customerName"
                      required
                      value={formData.customerName}
                      onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="customerPhone">Telefone *</Label>
                    <Input
                      id="customerPhone"
                      type="tel"
                      required
                      value={formData.customerPhone}
                      onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="customerEmail">E-mail (opcional)</Label>
                  <Input
                    id="customerEmail"
                    type="email"
                    value={formData.customerEmail}
                    onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Delivery Information (for physical products) */}
            {hasPhysicalProduct && (
              <Card>
                <CardHeader>
                  <CardTitle>Informações de Entrega</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="deliveryAddress">Endereço de Entrega *</Label>
                    <Textarea
                      id="deliveryAddress"
                      required
                      value={formData.deliveryAddress}
                      onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                      placeholder="Rua, Bairro, Cidade, Província"
                    />
                  </div>
                  <div>
                    <Label htmlFor="deliveryDate">Data de Entrega *</Label>
                    <select
                      id="deliveryDate"
                      required
                      value={formData.deliveryDate}
                      onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Selecione a data de entrega</option>
                      {(() => {
                        const now = new Date();
                        const currentHour = now.getHours();
                        const dates = [];
                        const daysOfWeek = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
                        
                        // Se for antes das 16h, incluir hoje
                        if (currentHour < 16) {
                          const today = new Date();
                          dates.push({
                            value: today.toISOString().split('T')[0],
                            label: `Hoje, ${daysOfWeek[today.getDay()]} (${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear()})`
                          });
                        }
                        
                        // Adicionar próximos 3 dias
                        for (let i = 1; i <= 3; i++) {
                          const date = new Date();
                          date.setDate(date.getDate() + i);
                          dates.push({
                            value: date.toISOString().split('T')[0],
                            label: `${daysOfWeek[date.getDay()]}, ${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`
                          });
                        }
                        
                        return dates.map(date => (
                          <option key={date.value} value={date.value}>{date.label}</option>
                        ));
                      })()}
                    </select>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Game Information for Each Item (apenas para digital_game) */}
            {items.filter(item => item.productSubtype === 'digital_game').map((item) => {
              const gameData = gameDataByProduct[item.productId] || { playerId: "", playerNickname: "" };
              return (
                <Card key={item.productId}>
                  <CardHeader>
                    <CardTitle>Informações do Jogo - {item.gameName}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <p className="text-sm text-blue-800">
                        {item.productName} (Quantidade: {item.quantity})
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor={`playerId-${item.productId}`}>ID do Jogador *</Label>
                        <Input
                          id={`playerId-${item.productId}`}
                          required
                          value={gameData.playerId}
                          onChange={(e) => setGameDataByProduct({
                            ...gameDataByProduct,
                            [item.productId]: { ...gameData, playerId: e.target.value }
                          })}
                          placeholder="Digite seu ID no jogo"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`playerNickname-${item.productId}`}>Nickname (opcional)</Label>
                        <Input
                          id={`playerNickname-${item.productId}`}
                          value={gameData.playerNickname}
                          onChange={(e) => setGameDataByProduct({
                            ...gameDataByProduct,
                            [item.productId]: { ...gameData, playerNickname: e.target.value }
                          })}
                          placeholder="Seu nome no jogo"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            
            {/* Informação para Digital-Outros */}
            {items.some(item => item.productSubtype === 'digital_other') && (
              <Card>
                <CardHeader>
                  <CardTitle>Informações de Entrega Digital</CardTitle>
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
              <CardHeader>
                <CardTitle>Convite e Descontos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="affiliateCode">Código de Convite (Opcional)</Label>
                  <Input
                    id="affiliateCode"
                    placeholder="Ex: MDDELVIS11"
                    value={formData.affiliateCode}
                    onChange={(e) => setFormData({ ...formData, affiliateCode: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Se você foi convidado por alguém, insira o código aqui.
                  </p>
                </div>

                {user && (trpc.user.affiliate.stats.useQuery().data?.balance || 0) > 0 && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="useAffiliateBalance" className="text-green-800 font-bold">Usar Saldo de Afiliado</Label>
                      <span className="text-sm font-medium text-green-700">
                        Disponível: {formatPrice(trpc.user.affiliate.stats.useQuery().data?.balance || 0)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        id="useAffiliateBalance"
                        type="number"
                        placeholder="Valor a usar"
                        value={formData.useAffiliateBalance || ""}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          const max = trpc.user.affiliate.stats.useQuery().data?.balance || 0;
                          setFormData({ ...formData, useAffiliateBalance: Math.min(val, max) });
                        }}
                      />
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setFormData({ ...formData, useAffiliateBalance: trpc.user.affiliate.stats.useQuery().data?.balance || 0 })}
                      >
                        Máximo
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle>Método de Pagamento</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={formData.paymentMethod}
                  onValueChange={(value) => setFormData({ ...formData, paymentMethod: value as PaymentMethod })}
                >
                  {PAYMENT_METHODS && Object.entries(PAYMENT_METHODS).map(([key, method]) => {
                    if (!method) return null;
                    return (
                      <div key={key} className="flex items-start space-x-3 space-y-0 rounded-md border p-4">
                        <RadioGroupItem value={key} id={key} />
                        <div className="flex-1">
                          <Label htmlFor={key} className="font-medium cursor-pointer">
                            {method.name || key}
                          </Label>
                          {method && "number" in method && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Número: {(method as any).number}
                            </p>
                          )}
                          {method && "holder" in method && (
                            <p className="text-sm text-muted-foreground">
                              Titular: {(method as any).holder}
                            </p>
                          )}
                          {method && "description" in method && (
                            <p className="text-sm text-muted-foreground mt-1">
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

            {/* Additional Notes */}
            <Card>
              <CardHeader>
                <CardTitle>Observações (opcional)</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Informações adicionais sobre o pedido..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                />
              </CardContent>
            </Card>

            {/* Payment Proof Upload */}
            <Card>
              <CardHeader>
                <CardTitle>Comprovante de Pagamento (opcional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Se ja realizou o pagamento, envie uma imagem do comprovante para acelerar a confirmacao.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="proofFile">Selecione a imagem do comprovante</Label>
                  <Input
                    id="proofFile"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleProofFileChange}
                    className="cursor-pointer"
                  />
                  <p className="text-xs text-muted-foreground">
                    Formatos aceitos: JPG, PNG, GIF, PDF. Tamanho máximo: 5MB
                  </p>
                </div>
                {proofFile && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">
                      Arquivo selecionado: {proofFile.name}
                    </p>
                    {proofPreview && (
                      <img
                        src={proofPreview}
                        alt="Preview do comprovante"
                        className="max-w-xs max-h-48 rounded-md border"
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => (
                  <div key={item.productId} className="flex justify-between">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.gameName} - Quantidade: {item.quantity}
                      </p>
                    </div>
                    <p className="font-medium">{formatPrice(item.productPrice * item.quantity)}</p>
                  </div>
                ))}
                {user && user.points > 0 && (
                  <div className="space-y-2 border p-3 rounded-lg">
                    <Label htmlFor="usePoints">Usar Pontos de Fidelidade ({user.points} disponíveis)</Label>
                    <Input
                      id="usePoints"
                      type="number"
                      min={0}
                      max={user.points}
                      value={formData.usePoints}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        setFormData({ ...formData, usePoints: Math.min(user.points, Math.max(0, value)) });
                      }}
                      placeholder="Pontos a usar"
                    />
                    {formData.usePoints > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Desconto de Pontos</span>
                        <span>- {formatPrice(formData.usePoints * 100)}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Subtotal</span>
                    <span className="text-primary">{formatPrice(totalAmount)}</span>
                  </div>
                  {hasPhysicalProduct && (
                    <div className="flex justify-between">
                      <span>Custo de Entrega</span>
                      <span>{formatPrice(totalShippingCost)}</span>
                    </div>
                  )}
                  {formData.useAffiliateBalance > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Desconto de Afiliado</span>
                      <span>- {formatPrice(formData.useAffiliateBalance)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Final</span>
                    <span className="text-primary">{formatPrice(Math.max(0, totalAmount + totalShippingCost - (formData.usePoints * 100) - formData.useAffiliateBalance))}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Submit Buttons */}
            <div className="flex justify-center">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto px-12"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                Finalizar a Compra
              </Button>
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Após criar o pedido, você será redirecionado para o WhatsApp em 5 segundos
            </p>
          </form>
        </div>
      </main>

      <Footer />
      
      {/* WhatsApp Redirect Modal */}
      <WhatsAppRedirectModal
        isOpen={showRedirectModal}
        orderNumber={createdOrderNumber}
        onRedirect={handleRedirect}
        onCancel={handleCancelRedirect}
      />
    </div>
  );
}
