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
import { Loader2 } from "lucide-react";
import WhatsAppRedirectModal from "@/components/WhatsAppRedirectModal";

type PaymentMethod = keyof typeof PAYMENT_METHODS;

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { items, totalAmount, clearCart } = useCart();
  const hasPhysicalProduct = items.some(item => item.categoryType === 'physical');
  const totalShippingCost = items.reduce((acc, item) => acc + (item.categoryType === 'physical' ? item.shippingCost || 0 : 0), 0);
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const gameDataQuery = trpc.user.gameData.useQuery(undefined, { enabled: !!user });

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    paymentMethod: "express" as PaymentMethod,
    notes: "",
    usePoints: 0,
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
        toast.error('Por favor, selecione uma imagem ou PDF válido');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('O arquivo deve ter no máximo 5MB');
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
        customerName: prev.customerName || `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        customerEmail: prev.customerEmail || user.email || "",
        customerPhone: prev.customerPhone || user.phone || "",
      }));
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
        deliveryAddress: hasPhysicalProduct ? formData.deliveryAddress : undefined,
        deliveryDate: hasPhysicalProduct ? formData.deliveryDate : undefined,
      });

      // 🔹 ENVIAR DADOS PARA WEBHOOK N8N
      try {
        await fetch('https://mdrecargas.app.n8n.cloud/webhook-test/pedido', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: result.orderNumber,
            customerName: formData.customerName,
            customerEmail: formData.customerEmail || "N/A",
            customerPhone: formData.customerPhone,
            paymentMethod: formData.paymentMethod,
            notes: formData.notes || undefined,
            totalAmount: totalAmount + totalShippingCost - (formData.usePoints * 100),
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
          }),
        });
        console.log('Pedido enviado para webhook n8n com sucesso!');
      } catch (err) {
        console.error('Erro ao enviar pedido para webhook n8n:', err);
      }

      const orderNumberDisplay = result.orderNumber;
      const paymentInfo = PAYMENT_METHODS[formData.paymentMethod];

      let message = `*Novo Pedido - Morásio Digital*\n` +
        `*Número do Pedido:* ${result.orderNumber}\n\n` +
        `*Cliente:* ${formData.customerName}\n` +
        `*Telefone:* ${formData.customerPhone}\n` +
        `*Email:* ${formData.customerEmail || "N/A"}\n\n` +
        `*Itens do Pedido:*\n`;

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

      message += `\n*Valor Total:* ${formatPrice(totalAmount + totalShippingCost - (formData.usePoints * 100))}\n` +
        `*Método de Pagamento:* ${paymentInfo.name}\n` +
        `${"number" in paymentInfo ? `*Número:* ${paymentInfo.number}\n` : ""}` +
        `${formData.notes ? `\n*Observações:* ${formData.notes}` : ""}`;

      setWhatsappMessage(message);
      setCreatedOrderNumber(result.orderNumber);
      setShowRedirectModal(true);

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
    window.location.href = getWhatsAppLink(whatsappMessage);
    setShowRedirectModal(false);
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
            {/* ... todo seu formulário aqui, sem alterações ... */}
            <div className="flex justify-center">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto px-12"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                Finalizar Compra
              </Button>
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Após criar o pedido, você será redirecionado para o WhatsApp em 3 segundos
            </p>
          </form>
        </div>
      </main>
      <Footer />
      <WhatsAppRedirectModal
        isOpen={showRedirectModal}
        orderNumber={createdOrderNumber}
        onRedirect={handleRedirect}
        onCancel={handleCancelRedirect}
      />
    </div>
  );
}
