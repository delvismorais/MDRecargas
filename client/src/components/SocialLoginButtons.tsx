/**
 * Componente de Botões de Login Social (2026)
 * Usa Google Identity Services (GIS) e Facebook SDK v25.0+
 * 
 * Características:
 * - Google: Usa ID Token (sem Client Secret no frontend)
 * - Facebook: Usa Access Token
 * - Ambos validados no backend
 */

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface SocialLoginButtonsProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

declare global {
  interface Window {
    google?: any;
    FB?: any;
  }
}

export function SocialLoginButtons({ onSuccess, onError }: SocialLoginButtonsProps) {
  const [isLoading, setIsLoading] = useState<"google" | "facebook" | null>(null);
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const [facebookLoaded, setFacebookLoaded] = useState(false);

  const googleLoginMutation = trpc.auth.googleLogin.useMutation();
  const facebookLoginMutation = trpc.auth.facebookLogin.useMutation();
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

  // Carregar Facebook SDK
  useEffect(() => {
    window.fbAsyncInit = function () {
      if (window.FB) {
        window.FB.init({
          appId: import.meta.env.VITE_FACEBOOK_APP_ID,
          cookie: true, // Habilita cookies para o servidor acessar a sessão
          xfbml: true,
          version: "v25.0",
        });
        setFacebookLoaded(true);
      }
    };

    // Carrega o SDK de forma assíncrona
    (function (d, s, id) {
      var js, fjs = d.getElementsByTagName(s)[0];
      if (d.getElementById(id)) return;
      js = d.createElement(s) as HTMLScriptElement;
      js.id = id;
      js.src = "https://connect.facebook.net/en_US/sdk.js";
      fjs.parentNode?.insertBefore(js, fjs);
    }(document, 'script', 'facebook-jssdk'));
  }, []);

  const handleGoogleLogin = async () => {
    if (!googleLoaded || !window.google) {
      toast.error("Google Identity Services não carregou");
      return;
    }

    setIsLoading("google");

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
            const message = error.message || "Erro ao fazer login com Google";
            toast.error(message);
            onError?.(message);
          } finally {
            setIsLoading(null);
          }
        },
        error_callback: () => {
          toast.error("Erro ao fazer login com Google");
          setIsLoading(null);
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
      const message = error.message || "Erro ao conectar com Google";
      toast.error(message);
      onError?.(message);
      setIsLoading(null);
    }
  };

  const handleFacebookLogin = async () => {
    if (!facebookLoaded || !window.FB) {
      toast.error("Facebook SDK não carregou");
      return;
    }

    setIsLoading("facebook");

    try {
      window.FB.login(
        async (response: any) => {
          try {
            if (!response.authResponse) {
              throw new Error("Falha na autenticação do Facebook");
            }

            const { accessToken } = response.authResponse;

            // Enviar o Access Token para o backend para validação
            const result = await facebookLoginMutation.mutateAsync({
              accessToken,
            });

            if (result.success) {
              // Invalidar cache de usuário
              await utils.auth.me.invalidate();
              await utils.auth.me.refetch();

              toast.success("Login com Facebook realizado com sucesso!");
              onSuccess?.();
            }
          } catch (error: any) {
            const message = error.message || "Erro ao fazer login com Facebook";
            toast.error(message);
            onError?.(message);
          } finally {
            setIsLoading(null);
          }
        },
        { scope: "public_profile,email" }
      );
    } catch (error: any) {
      const message = error.message || "Erro ao conectar com Facebook";
      toast.error(message);
      onError?.(message);
      setIsLoading(null);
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

      <div className="grid grid-cols-2 gap-3">
        {/* Botão Google */}
        <Button
          type="button"
          variant="outline"
          onClick={handleGoogleLogin}
          disabled={isLoading !== null || !googleLoaded}
          className="w-full"
        >
          {isLoading === "google" ? (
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
          {isLoading === "google" ? "Conectando..." : "Google"}
        </Button>

        {/* Botão Facebook */}
        <Button
          type="button"
          variant="outline"
          onClick={handleFacebookLogin}
          disabled={isLoading !== null || !facebookLoaded}
          className="w-full"
        >
          {isLoading === "facebook" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
              />
            </svg>
          )}
          {isLoading === "facebook" ? "Conectando..." : "Facebook"}
        </Button>
      </div>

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
