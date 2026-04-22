import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Home, MessageCircle } from "lucide-react";
import { getWhatsAppLink } from "@/const";

export default function OrderSuccess() {
  const [, setLocation] = useLocation();
  // Extrair parâmetros da URL
  const searchParams = new URLSearchParams(window.location.search);
  const orderNumber = searchParams.get("orderNumber");
  const openWhatsApp = searchParams.get("openWhatsApp") === "true";
  const msg = searchParams.get("msg");

  useEffect(() => {
    if (!orderNumber) {
      setLocation("/");
      return;
    }

    // Se solicitado, redirecionar para o WhatsApp
    if (openWhatsApp && msg) {
      const whatsappUrl = getWhatsAppLink(decodeURIComponent(msg));
      // Usar um pequeno delay para garantir que a página carregou
      const timer = setTimeout(() => {
        window.location.href = whatsappUrl;
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [orderNumber, openWhatsApp, msg, setLocation]);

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
            <div className="flex flex-col gap-3">
              {msg && (
                <Button
                  onClick={() => {
                    window.location.href = getWhatsAppLink(decodeURIComponent(msg));
                  }}
                  className="w-full gap-2 bg-green-500 hover:bg-green-600 text-white"
                  size="lg"
                >
                  <MessageCircle className="h-5 w-5" />
                  Enviar Pedido no WhatsApp
                </Button>
              )}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={() => setLocation(`/pedido/${orderNumber}`)}
                  className="flex-1 gap-2 bg-blue-600 hover:bg-blue-700"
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
            </div>


          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
