import { useEffect, useState, useRef } from "react";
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
  // Guarda se o utilizador já abriu o WhatsApp manualmente para não abrir duas vezes
  const hasOpenedRef = useRef(false);

  const openWhatsApp = () => {
    if (!hasOpenedRef.current) {
      hasOpenedRef.current = true;
      // Abre o WhatsApp numa nova aba — funciona sempre que chamado por interação direta
      window.open(whatsappLink, "_blank", "noopener,noreferrer");
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      setProgress(0);
      return;
    }

    const interval = setInterval(() => {
      setCountdown((prev) => {
        const next = prev - 1;
        setProgress(((5 - next) / 5) * 100);
        return next;
      });
    }, 1000);

    // Após 5 segundos, fecha o modal e navega para o acompanhamento.
    // NÃO tentamos abrir o WhatsApp aqui de forma automática porque os browsers
    // modernos bloqueiam window.open() chamado de forma assíncrona (fora de um
    // evento direto do utilizador). O utilizador deve clicar no botão abaixo.
    const redirectTimeout = setTimeout(() => {
      clearInterval(interval);
      onClose();
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(redirectTimeout);
    };
  }, [isOpen, onClose]);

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
                Clique no botão abaixo para ir ao WhatsApp
              </p>
            </div>
            <div className="text-6xl font-bold text-primary tabular-nums">
              {countdown}
            </div>
            <p className="text-sm text-muted-foreground mt-1">segundos para fechar</p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-center text-muted-foreground">
              A janela fecha automaticamente em {countdown}s — clique no botão para abrir o WhatsApp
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
              onClick={openWhatsApp}
              className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
              size="lg"
            >
              <ExternalLink className="h-4 w-4" />
              Ir para WhatsApp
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
