import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Home } from "lucide-react";

export default function OrderSuccess() {
  const [, setLocation] = useLocation();
  // Extrair orderNumber da URL usando a API nativa do browser
  const searchParams = new URLSearchParams(window.location.search);
  const orderNumber = searchParams.get("orderNumber");
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    if (!orderNumber) {
      setLocation("/");
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setLocation(`/pedido/${orderNumber}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [orderNumber, setLocation]);

  if (!orderNumber) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-16">
        <div className="container px-4 sm:px-6 max-w-2xl mx-auto">
          <div className="space-y-8">
            {/* Success Icon */}
            <div className="flex justify-center">
              <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-6 animate-pulse">
                <CheckCircle2 className="h-24 w-24 text-green-600 dark:text-green-400" />
              </div>
            </div>

            {/* Main Message */}
            <div className="text-center space-y-3">
              <h1 className="text-4xl sm:text-5xl font-bold text-green-600 dark:text-green-400">
                Parabéns! 🎉
              </h1>
              <p className="text-xl sm:text-2xl text-foreground font-semibold">
                Seu pedido foi criado com sucesso!
              </p>
              <p className="text-muted-foreground">
                Obrigado por escolher a Morásio Digital
              </p>
            </div>

            {/* Order Number Card */}
            <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20">
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">Número do Pedido</p>
                  <p className="text-3xl font-bold font-mono text-green-600 dark:text-green-400">
                    {orderNumber}
                  </p>
                  <p className="text-xs text-muted-foreground pt-2">
                    Guarde este número para acompanhar seu pedido
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Info Box */}
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">1</span>
                    </div>
                    <div>
                      <p className="font-semibold">Pedido Recebido</p>
                      <p className="text-sm text-muted-foreground">
                        Seu pedido foi registrado no sistema e está sendo processado.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">2</span>
                    </div>
                    <div>
                      <p className="font-semibold">Acompanhe em Tempo Real</p>
                      <p className="text-sm text-muted-foreground">
                        Clique no botão abaixo para ver o status e detalhes do seu pedido.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">3</span>
                    </div>
                    <div>
                      <p className="font-semibold">Suporte Disponível</p>
                      <p className="text-sm text-muted-foreground">
                        Qualquer dúvida? Entre em contato conosco via WhatsApp.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => setLocation(`/pedido/${orderNumber}`)}
                className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <ArrowRight className="h-4 w-4" />
                Acompanhar Pedido
              </Button>
              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="flex-1 gap-2"
                size="lg"
              >
                <Home className="h-4 w-4" />
                Voltar ao Início
              </Button>
            </div>

            {/* Auto-redirect Message */}
            <div className="text-center text-sm text-muted-foreground bg-muted/50 rounded-lg p-4">
              <p>
                Redirecionando para o acompanhamento do pedido em <span className="font-bold text-foreground">{countdown}s</span>...
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
