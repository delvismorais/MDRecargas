/**
 * Componente de Botão de Login Social (2026)
 * Usa Google Identity Services (GIS)
 * 
 * Características:
 * - Google: Usa ID Token (sem Client Secret no frontend)
 * - Validado no backend
 */

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

interface SocialLoginButtonsProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

declare global {
  interface Window {
    google?: any;
  }
}

export function SocialLoginButtons({ onSuccess, onError }: SocialLoginButtonsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoaded, setGoogleLoaded] = useState(false);

  const googleLoginMutation = trpc.auth.googleLogin.useMutation();
  const utils = trpc.useUtils();

  // Carregar Google Identity Services
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google) {
        setGoogleLoaded(true);
      }
    };
    document.head.appendChild(script);
  }, []);

  const handleGoogleLogin = async () => {
    if (!googleLoaded || !window.google) {
      toast.error("Google Identity Services não carregou");
      return;
    }

    setIsLoading(true);

    try {
      // Usar Google Identity Services para obter o ID Token
      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: async (response: any) => {
          try {
            if (!response.credential) {
              throw new Error("Nenhum token recebido do Google");
            }

            // Enviar o ID Token para o backend para validação
            console.log("[OAuth] ID Token received, sending to backend...");
            const result = await googleLoginMutation.mutateAsync({
              idToken: response.credential,
            });

            if (result.success) {
              // Invalidar cache de usuário
              await utils.auth.me.invalidate();
              await utils.auth.me.refetch();

              toast.success("Login com Google realizado com sucesso!");
              onSuccess?.();
            }
          } catch (error: any) {
            const message = getFriendlyErrorMessage(error, "Não foi possível entrar com Google.");
            toast.error(message);
            onError?.(message);
          } finally {
            setIsLoading(false);
          }
        },
        error_callback: () => {
          toast.error("Erro ao fazer login com Google");
          setIsLoading(false);
        },
      });

      // Renderizar o botão do Google
      window.google.accounts.id.renderButton(
        document.getElementById("google-login-button"),
        {
          theme: "outline",
          size: "large",
          width: "100%",
          text: "signin_with",
        }
      );

      // Disparar o clique programaticamente
      const googleButton = document.getElementById("google-login-button");
      if (googleButton) {
        const button = googleButton.querySelector("div[role='button']") as HTMLElement;
        button?.click();
      }
    } catch (error: any) {
      const message = getFriendlyErrorMessage(error, "Não foi possível conectar ao Google.");
      toast.error(message);
      onError?.(message);
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">Ou continue com</span>
        </div>
      </div>

      {/* Botão Google */}
      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        disabled={isLoading || !googleLoaded}
        className="w-full"
      >
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        )}
        {isLoading ? "Conectando..." : "Google"}
      </Button>

      {/* Container oculto para o botão do Google */}
      <div id="google-login-button" className="hidden"></div>

      <p className="text-xs text-center text-gray-500 mt-4">
        Ao conectar, você concorda com nossos{" "}
        <a href="/termos" className="text-blue-600 hover:underline">
          Termos de Serviço
        </a>{" "}
        e{" "}
        <a href="/privacidade" className="text-blue-600 hover:underline">
          Política de Privacidade
        </a>
      </p>
    </div>
  );
}
