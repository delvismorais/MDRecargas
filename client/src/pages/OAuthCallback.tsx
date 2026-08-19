/**
 * Página de Callback OAuth
 * Processa o retorno do Google/Facebook após autenticação
 * 
 * Rota: /auth/callback?code=...&state=...
 */

import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

export default function OAuthCallback() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);

  const googleCallbackMutation = trpc.auth.googleCallback.useMutation();
  const facebookCallbackMutation = trpc.auth.facebookCallback.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    const processCallback = async () => {
      try {
        // Parse URL parameters
        const params = new URLSearchParams(search);
        const code = params.get("code");
        const state = params.get("state");
        const error = params.get("error");
        const errorDescription = params.get("error_description");

        // Verifica se houve erro na autenticação
        if (error) {
          const errorMsg = getFriendlyErrorMessage(errorDescription || error, "Não foi possível concluir a autenticação.");
          setError(errorMsg);
          toast.error(errorMsg);
          setIsProcessing(false);
          return;
        }

        // Valida parâmetros obrigatórios
        if (!code || !state) {
          const errorMsg = "Parâmetros de autenticação inválidos";
          setError(errorMsg);
          toast.error(errorMsg);
          setIsProcessing(false);
          return;
        }

        // Obtém tipo de callback do sessionStorage
        const callbackType = sessionStorage.getItem("oauth_callback_type") || "google";
        sessionStorage.removeItem("oauth_callback_type");

        // Chama callback apropriado
        let result;
        if (callbackType === "facebook") {
          result = await facebookCallbackMutation.mutateAsync({
            code,
            state,
          });
        } else {
          result = await googleCallbackMutation.mutateAsync({
            code,
            state,
          });
        }

        if (result.success) {
          // Invalida cache de usuário
          await utils.auth.me.invalidate();
          await utils.auth.me.refetch();

          toast.success(`Login com ${callbackType === "facebook" ? "Facebook" : "Google"} realizado com sucesso!`);
          
          // Redireciona para home após 1 segundo
          setTimeout(() => {
            setLocation("/");
          }, 1000);
        }
      } catch (error: any) {
        console.error("[OAuth Callback] Error:", error);
        const errorMsg = getFriendlyErrorMessage(error, "Não foi possível concluir a autenticação.");
        setError(errorMsg);
        toast.error(errorMsg);
        setIsProcessing(false);
      }
    };

    processCallback();
  }, [search, googleCallbackMutation, facebookCallbackMutation, utils, setLocation]);

  if (isProcessing && !error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl">Processando Login</CardTitle>
            <CardDescription>Aguarde enquanto autenticamos sua conta...</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-red-200">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <CardTitle className="text-2xl">Erro na Autenticação</CardTitle>
            </div>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <button
              onClick={() => {
                setLocation("/login");
              }}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
            >
              Voltar para Login
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
