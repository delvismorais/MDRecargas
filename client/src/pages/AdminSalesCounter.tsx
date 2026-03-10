import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import AdminLayout from "..//pages/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "..//components/ui/card";
import { Button } from "..//components/ui/button";
import { Input } from "..//components/ui/input";
import { Label } from "..//components/ui/label";
import { Switch } from "..//components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "..//components/ui/select";
import { Separator } from "..//components/ui/separator";
import { Badge } from "..//components/ui/badge";
import { trpc } from "..//lib/trpc";
import { toast } from "sonner";
import { TrendingUp, Flame, Save, Info, RefreshCw } from "lucide-react";

export default function AdminSalesCounter() {
  const [, navigate] = useLocation();
  const { data: user } = trpc.auth.me.useQuery();
  const { data: settings, refetch } = trpc.salesCounter.getSettings.useQuery();
  const { data: currentCounter } = trpc.salesCounter.get.useQuery();
  const updateSettings = trpc.salesCounter.updateSettings.useMutation();

  const [baseCount, setBaseCount] = useState(0);
  const [isAutomatic, setIsAutomatic] = useState(true);
  const [displayPeriod, setDisplayPeriod] = useState<"today" | "week" | "month" | "all">("today");

  // Redirect if not admin
  useEffect(() => {
    if (user && user.role !== "admin") {
      navigate("/");
    }
  }, [user, navigate]);

  // Load settings
  useEffect(() => {
    if (settings) {
      setBaseCount(settings.baseCount);
      setIsAutomatic(settings.isAutomatic === 1);
      setDisplayPeriod(settings.displayPeriod);
    }
  }, [settings]);

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({
        baseCount,
        isAutomatic: isAutomatic ? 1 : 0,
        displayPeriod,
      });
      toast.success("Configurações salvas com sucesso!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar configurações");
    }
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  const getPeriodLabel = (period: string) => {
    switch (period) {
      case "today": return "Hoje";
      case "week": return "Esta Semana";
      case "month": return "Este Mês";
      case "all": return "Total";
      default: return period;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Contador de Vendas</h1>
          <p className="text-muted-foreground">
            Configure o contador de social proof exibido na página inicial
          </p>
        </div>

        <Separator />

        {/* Preview Card */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Visualização Atual
            </CardTitle>
            <CardDescription>
              Como o contador está sendo exibido no site
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 p-6 bg-card rounded-lg border-2 border-border">
              <Flame className="h-6 w-6 text-orange-500 animate-pulse" />
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold tabular-nums">
                  +{currentCounter?.count?.toLocaleString("pt-AO") || "0"}
                </span>
                <span className="text-lg font-medium text-muted-foreground">
                  recargas {currentCounter?.period ? getPeriodLabel(currentCounter.period).toLowerCase() : "hoje"}
                </span>
              </div>
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4" />
              <span>
                {currentCounter?.isAutomatic 
                  ? "Contador automático baseado em pedidos reais" 
                  : "Contador manual configurado pelo administrador"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle>Configurações do Contador</CardTitle>
            <CardDescription>
              Ajuste como o contador de vendas é calculado e exibido
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Automatic Mode */}
            <div className="flex items-center justify-between space-x-4">
              <div className="flex-1">
                <Label htmlFor="automatic" className="text-base font-medium">
                  Modo Automático
                </Label>
                <p className="text-sm text-muted-foreground mt-1">
                  Conta automaticamente os pedidos do período selecionado
                </p>
              </div>
              <Switch
                id="automatic"
                checked={isAutomatic}
                onCheckedChange={setIsAutomatic}
              />
            </div>

            <Separator />

            {/* Display Period */}
            <div className="space-y-2">
              <Label htmlFor="period" className="text-base font-medium">
                Período de Exibição
              </Label>
              <p className="text-sm text-muted-foreground mb-3">
                Selecione o período para contagem {isAutomatic ? "automática" : ""}
              </p>
              <Select value={displayPeriod} onValueChange={(value: any) => setDisplayPeriod(value)}>
                <SelectTrigger id="period">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Hoje</Badge>
                      <span>Pedidos de hoje</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="week">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Semana</Badge>
                      <span>Últimos 7 dias</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="month">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Mês</Badge>
                      <span>Mês atual</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="all">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Total</Badge>
                      <span>Todos os pedidos</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Base Count */}
            <div className="space-y-2">
              <Label htmlFor="baseCount" className="text-base font-medium">
                Contador Base
              </Label>
              <p className="text-sm text-muted-foreground mb-3">
                {isAutomatic 
                  ? "Valor adicional somado aos pedidos reais (útil para incluir vendas offline ou de outros canais)"
                  : "Valor fixo a ser exibido (modo manual)"}
              </p>
              <Input
                id="baseCount"
                type="number"
                min="0"
                value={baseCount}
                onChange={(e) => setBaseCount(parseInt(e.target.value) || 0)}
                className="max-w-xs"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Exemplo: Se você tem 500 vendas offline e {isAutomatic ? "100 pedidos online hoje" : "quer mostrar 500"}, 
                o contador exibirá {isAutomatic ? "600" : "500"}
              </p>
            </div>

            <Separator />

            {/* Info Box */}
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex gap-3">
                <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    Como funciona?
                  </p>
                  <ul className="space-y-1 text-blue-800 dark:text-blue-200">
                    <li>
                      <strong>Modo Automático:</strong> Conta os pedidos do banco de dados no período selecionado + contador base
                    </li>
                    <li>
                      <strong>Modo Manual:</strong> Exibe apenas o valor do contador base (você controla totalmente o número)
                    </li>
                    <li>
                      <strong>Social Proof:</strong> Números mais altos transmitem confiança e urgência aos visitantes
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex gap-3 pt-4">
              <Button 
                onClick={handleSave} 
                disabled={updateSettings.isPending}
                className="gap-2"
              >
                {updateSettings.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Salvar Configurações
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => refetch()}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Atualizar
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Statistics Card */}
        {isAutomatic && (
          <Card>
            <CardHeader>
              <CardTitle>Estatísticas</CardTitle>
              <CardDescription>
                Resumo dos pedidos por período
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Hoje</p>
                  <p className="text-2xl font-bold">
                    {displayPeriod === "today" ? (currentCounter?.count || 0) - baseCount : "—"}
                  </p>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Esta Semana</p>
                  <p className="text-2xl font-bold">
                    {displayPeriod === "week" ? (currentCounter?.count || 0) - baseCount : "—"}
                  </p>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Este Mês</p>
                  <p className="text-2xl font-bold">
                    {displayPeriod === "month" ? (currentCounter?.count || 0) - baseCount : "—"}
                  </p>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Total</p>
                  <p className="text-2xl font-bold">
                    {displayPeriod === "all" ? (currentCounter?.count || 0) - baseCount : "—"}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                * Valores mostram apenas pedidos do banco de dados (sem o contador base)
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
