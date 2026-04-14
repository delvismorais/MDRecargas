import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, MessageCircle, ExternalLink } from "lucide-react";

interface WhatsAppRedirectModalProps {
  orderNumber: string;
  whatsappLink: string;
  onClose: () => void;
}

export default function WhatsAppRedirectModal({
  orderNumber,
  whatsappLink,
  onClose,
}: WhatsAppRedirectModalProps) {
  const isOpen = true; // Controlled by parent rendering
  const [countdown, setCountdown] = useState(5);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      setProgress(0);
      return;
    }

    const interval = setInterval(() => {
      setCountdown((prev) => prev - 1);
      
      setProgress((prev) => {
        const newProgress = prev + (100 / 5); // 100 / 5 por segundo
        return newProgress >= 100 ? 100 : newProgress;
      });
    }, 1000);

    const redirectTimeout = setTimeout(() => {
      clearInterval(interval);
      // Redireciona para o WhatsApp
      window.open(whatsappLink, '_blank');
      // Fecha o modal e navega para o acompanhamento
      onClose();
    }, 5000); // 5 segundos

    return () => {
      clearInterval(interval);
      clearTimeout(redirectTimeout);
    };
  }, [isOpen, whatsappLink, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-3">
              <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">
            Pedido Criado com Sucesso!
          </DialogTitle>
          <DialogDescription className="text-center text-base pt-2">
            Número do pedido: <span className="font-bold text-foreground">{orderNumber}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Countdown Display */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <MessageCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium">
                Redirecionando para WhatsApp em
              </p>
            </div>
            <div className="text-6xl font-bold text-primary tabular-nums">
              {countdown}
            </div>
            <p className="text-sm text-muted-foreground mt-1">segundos</p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-center text-muted-foreground">
              Preparando mensagem com os detalhes do seu pedido...
            </p>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>O que acontecerá:</strong>
            </p>
            <ul className="text-sm text-blue-800 dark:text-blue-200 mt-2 space-y-1 list-disc list-inside">
              <li>WhatsApp abrirá em nova aba</li>
              <li>Mensagem já estará preenchida</li>
              <li>Basta enviar para confirmar</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => {
                window.open(whatsappLink, '_blank');
                onClose();
              }}
              className="flex-1 gap-2"
              size="lg"
            >
              <ExternalLink className="h-4 w-4" />
              Ir Agora para WhatsApp
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1"
              size="lg"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
