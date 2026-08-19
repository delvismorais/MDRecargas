import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SocialLoginButtons } from "@/components/SocialLoginButtons";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

type LoginMode = "login" | "request" | "reset";

export default function Login() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<LoginMode>("login");
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [recoveryData, setRecoveryData] = useState({ email: "", token: "", password: "", confirmPassword: "" });
  const [isLoading, setIsLoading] = useState(false);

  const loginMutation = trpc.auth.login.useMutation();
  const requestPasswordResetMutation = trpc.auth.requestPasswordReset.useMutation();
  const resetPasswordMutation = trpc.auth.resetPassword.useMutation();
  const utils = trpc.useUtils();

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast.error("Preencha o e-mail e a senha.");
      return;
    }
    setIsLoading(true);
    try {
      await loginMutation.mutateAsync(loginData);
      await utils.auth.me.invalidate();
      await utils.auth.me.refetch();
      toast.success("Login realizado com sucesso!");
      setLocation("/");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "E-mail ou senha inválidos."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestReset = async (event: React.FormEvent) => {
    event.preventDefault();
    const email = recoveryData.email.trim().toLowerCase();
    if (!email) {
      toast.error("Informe o e-mail cadastrado.");
      return;
    }
    setIsLoading(true);
    try {
      await requestPasswordResetMutation.mutateAsync({ email });
      setRecoveryData((current) => ({ ...current, email }));
      setMode("reset");
      toast.success("Se o e-mail estiver cadastrado, o código foi enviado por e-mail e SMS.");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Não foi possível solicitar o código agora."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(recoveryData.token)) {
      toast.error("Informe o código de seis dígitos recebido.");
      return;
    }
    if (recoveryData.password.length < 8) {
      toast.error("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (recoveryData.password !== recoveryData.confirmPassword) {
      toast.error("As senhas não correspondem.");
      return;
    }
    setIsLoading(true);
    try {
      await resetPasswordMutation.mutateAsync({
        email: recoveryData.email.trim().toLowerCase(),
        token: recoveryData.token,
        password: recoveryData.password,
        confirmPassword: recoveryData.confirmPassword,
      });
      toast.success("Senha alterada. Já pode entrar com a nova senha.");
      setLoginData({ email: recoveryData.email, password: "" });
      setRecoveryData({ email: "", token: "", password: "", confirmPassword: "" });
      setMode("login");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Código inválido ou expirado."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLoginSuccess = () => setLocation("/");

  if (mode !== "login") {
    const isReset = mode === "reset";
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-3">
            <button type="button" onClick={() => setMode("login")} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-red-600">
              <ArrowLeft className="h-4 w-4" /> Voltar ao login
            </button>
            <CardTitle className="flex items-center gap-2 text-2xl"><KeyRound className="h-6 w-6 text-red-600" /> Recuperar senha</CardTitle>
            <CardDescription>
              {isReset
                ? "Insira o código de seis dígitos recebido por e-mail e SMS e defina uma nova senha."
                : "Informe o e-mail cadastrado. Enviaremos um código de uso único por e-mail e para o telefone associado à conta."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isReset ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="recovery-email">E-mail cadastrado</Label>
                  <Input id="recovery-email" type="email" value={recoveryData.email} onChange={(event) => setRecoveryData({ ...recoveryData, email: event.target.value })} placeholder="seu@email.com" disabled={isLoading} autoComplete="email" />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {isLoading ? "A enviar código..." : "Enviar código"}</Button>
                <p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />O código expira em 10 minutos e só pode ser utilizado uma vez.</p>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><Mail className="mr-1 inline h-4 w-4" /> Código enviado para os canais cadastrados. Não partilhe este código com ninguém.</div>
                <div className="space-y-2"><Label htmlFor="reset-email">E-mail da conta</Label><Input id="reset-email" type="email" value={recoveryData.email} onChange={(event) => setRecoveryData({ ...recoveryData, email: event.target.value })} disabled={isLoading} autoComplete="email" /></div>
                <div className="space-y-2"><Label htmlFor="reset-token">Código de 6 dígitos</Label><Input id="reset-token" inputMode="numeric" maxLength={6} value={recoveryData.token} onChange={(event) => setRecoveryData({ ...recoveryData, token: event.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="123456" disabled={isLoading} autoComplete="one-time-code" /></div>
                <div className="space-y-2"><Label htmlFor="reset-password">Nova senha</Label><Input id="reset-password" type="password" minLength={8} value={recoveryData.password} onChange={(event) => setRecoveryData({ ...recoveryData, password: event.target.value })} placeholder="Mínimo de 8 caracteres" disabled={isLoading} autoComplete="new-password" /></div>
                <div className="space-y-2"><Label htmlFor="reset-confirm-password">Confirmar nova senha</Label><Input id="reset-confirm-password" type="password" minLength={8} value={recoveryData.confirmPassword} onChange={(event) => setRecoveryData({ ...recoveryData, confirmPassword: event.target.value })} placeholder="Repita a nova senha" disabled={isLoading} autoComplete="new-password" /></div>
                <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {isLoading ? "A alterar senha..." : "Alterar senha"}</Button>
                <button type="button" onClick={() => setMode("request")} className="w-full text-center text-sm font-semibold text-blue-600 hover:underline">Solicitar outro código</button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2"><CardTitle className="text-2xl">Entrar</CardTitle><CardDescription>Faça login com seu e-mail e senha ou use sua conta Google.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="email">E-mail</Label><Input id="email" name="email" type="email" value={loginData.email} onChange={(event) => setLoginData({ ...loginData, email: event.target.value })} placeholder="seu@email.com" disabled={isLoading} autoComplete="email" /></div>
            <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Senha</Label><button type="button" onClick={() => { setRecoveryData({ ...recoveryData, email: loginData.email }); setMode("request"); }} className="text-xs font-semibold text-blue-600 hover:underline">Esqueci a senha</button></div><Input id="password" name="password" type="password" value={loginData.password} onChange={(event) => setLoginData({ ...loginData, password: event.target.value })} placeholder="••••••••" disabled={isLoading} autoComplete="current-password" /></div>
            <Button type="submit" className="w-full" disabled={isLoading}>{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {isLoading ? "Entrando..." : "Entrar"}</Button>
            <div className="text-center text-sm">Não tem conta? <button type="button" onClick={() => setLocation("/register")} className="font-medium text-blue-600 hover:underline">Criar conta</button></div>
          </form>
          <SocialLoginButtons onSuccess={handleSocialLoginSuccess} />
        </CardContent>
      </Card>
    </div>
  );
}
