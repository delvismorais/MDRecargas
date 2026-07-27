import { useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Home, MessageCircle, Package, Clock, Headphones } from "lucide-react";
import { getWhatsAppLink } from "@/const";
import { motion } from "framer-motion";

const STEPS = [
  {
    icon: Package,
    title: "Pedido Recebido",
    desc: "Seu pedido foi registrado no sistema e está sendo processado.",
    color: "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
  },
  {
    icon: Clock,
    title: "Acompanhe em Tempo Real",
    desc: "Clique no botão abaixo para ver o status e detalhes do seu pedido.",
    color: "bg-amber-100 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
  },
  {
    icon: Headphones,
    title: "Suporte Disponível",
    desc: "Qualquer dúvida? Entre em contato conosco via WhatsApp.",
    color: "bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400",
  },
];

export default function OrderSuccess() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const orderNumber = searchParams.get("orderNumber");
  const customerName = searchParams.get("customerName");
  const msg = searchParams.get("msg");

  useEffect(() => {
    if (!orderNumber) {
      setLocation("/");
    }
  }, [orderNumber, setLocation]);

  if (!orderNumber) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-16 bg-gradient-to-b from-green-50/50 to-transparent dark:from-green-950/10">
        <div className="container max-w-lg mx-auto">
          <div className="space-y-6">
            {/* Success Icon with rings */}
            <motion.div
              className="flex justify-center"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-green-200 dark:bg-green-800/30 animate-ping opacity-40" />
                <div className="relative rounded-full bg-green-100 dark:bg-green-900/30 p-6 shadow-lg shadow-green-200/50 dark:shadow-green-900/30">
                  <CheckCircle2 className="h-16 w-16 sm:h-20 sm:w-20 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </motion.div>

            {/* Main Message */}
            <motion.div
              className="text-center space-y-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <h1 className="text-2xl sm:text-4xl font-bold text-green-600 dark:text-green-400">
                Parabéns{customerName ? `, ${customerName.split(" ")[0]}` : ""}! 🎉
              </h1>
              <p className="text-base sm:text-xl text-foreground font-semibold">
                Pedido criado com sucesso!
              </p>
              <p className="text-sm text-muted-foreground">
                Obrigado por escolher a MD Recargas
              </p>
            </motion.div>

            {/* Order Number Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4 }}
            >
              <Card className="border-green-200 dark:border-green-800/40 bg-green-50/80 dark:bg-green-950/20 shadow-sm">
                <CardContent className="pt-5 pb-5">
                  <div className="text-center space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">
                      Número do Pedido
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold font-mono text-green-600 dark:text-green-400 tracking-wider">
                      {orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground pt-1">
                      Guarde este número para acompanhar seu pedido
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Steps */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
            >
              <Card>
                <CardContent className="pt-5 pb-5 space-y-4">
                  {STEPS.map(({ icon: Icon, title, desc, color }, i) => (
                    <motion.div
                      key={i}
                      className="flex gap-3"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.55 + i * 0.1, duration: 0.35 }}
                    >
                      <div
                        className={`flex-shrink-0 w-9 h-9 rounded-full ${color} flex items-center justify-center`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              className="flex flex-col gap-2.5"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.4 }}
            >
              {msg && (
                <Button
                  onClick={() => {
                    window.location.href = getWhatsAppLink(decodeURIComponent(msg));
                  }}
                  className="w-full gap-2 bg-green-500 hover:bg-green-600 text-white shadow-md shadow-green-200 dark:shadow-green-900/30"
                  size="lg"
                >
                  <MessageCircle className="h-5 w-5" />
                  Continuar no WhatsApp
                </Button>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  onClick={() => setLocation(`/pedido/${orderNumber}`)}
                  className="flex-1 gap-2"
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
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
