import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "..//components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "..//components/ui/card";
import { Input } from "..//components/ui/input";
import { Label } from "..//components/ui/label";
import { SocialLoginButtons } from "..//components/SocialLoginButtons";
import { trpc } from "..//lib/trpc";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  const loginMutation = trpc.auth.login.useMutation();
  const utils = trpc.useUtils();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate form
      if (!formData.email || !formData.password) {
        toast.error("Por favor, preencha todos os campos");
        setIsLoading(false);
        return;
      }

      await loginMutation.mutateAsync(formData);
      
      // Invalidate and refetch user query to refresh auth state
      await utils.auth.me.invalidate();
      await utils.auth.me.refetch();
      
      toast.success("Login realizado com sucesso!");
      setLocation("/");
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer login");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLoginSuccess = () => {
    // Redireciona para home após login social bem-sucedido
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl">Entrar</CardTitle>
          <CardDescription>Faça login com seu email e senha ou use uma rede social</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="seu@email.com"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                disabled={isLoading}
              />
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? "Entrando..." : "Entrar"}
            </Button>

            <div className="text-center text-sm">
              Não tem conta?{" "}
              <button
                type="button"
                onClick={() => setLocation("/register")}
                className="text-blue-600 hover:underline font-medium"
              >
                Criar conta
              </button>
            </div>
          </form>

          {/* Botões de Login Social */}
          <SocialLoginButtons onSuccess={handleSocialLoginSuccess} />
        </CardContent>
      </Card>
    </div>
  );
}
