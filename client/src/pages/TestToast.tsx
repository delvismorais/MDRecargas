import { useState } from "react";
import Header from "..//components/Header";
import Footer from "..//components/Footer";
import { Button } from "..//components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "..//components/ui/card";
import { Badge } from "..//components/ui/badge";
import { Input } from "..//components/ui/input";
import { Label } from "..//components/ui/label";
import { Separator } from "..//components/ui/separator";
import { toast } from "sonner";
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Info, 
  Bell,
  Loader2,
  Heart,
  ShoppingCart,
  Trash2,
  Save,
  Send,
  Download
} from "lucide-react";

export default function TestToast() {
  const [customMessage, setCustomMessage] = useState("Mensagem personalizada");
  const [customDescription, setCustomDescription] = useState("Descrição adicional");
  const [duration, setDuration] = useState(4000);

  // Testes básicos
  const testSuccess = () => {
    toast.success("Operação realizada com sucesso!");
  };

  const testError = () => {
    toast.error("Erro ao processar a operação");
  };

  const testWarning = () => {
    toast.warning("Atenção: Esta ação requer confirmação");
  };

  const testInfo = () => {
    toast.info("Informação importante para você");
  };

  // Testes com descrição
  const testSuccessWithDescription = () => {
    toast.success("Produto adicionado ao carrinho!", {
      description: "Você pode continuar comprando ou finalizar o pedido",
    });
  };

  const testErrorWithDescription = () => {
    toast.error("Falha no pagamento", {
      description: "Verifique os dados do cartão e tente novamente",
    });
  };

  // Testes com ações
  const testWithAction = () => {
    toast.success("Arquivo salvo com sucesso", {
      description: "Clique para visualizar",
      action: {
        label: "Visualizar",
        onClick: () => alert("Abrindo arquivo..."),
      },
    });
  };

  const testWithCancel = () => {
    toast.error("Tem certeza que deseja excluir?", {
      description: "Esta ação não pode ser desfeita",
      action: {
        label: "Excluir",
        onClick: () => toast.success("Item excluído"),
      },
      cancel: {
        label: "Cancelar",
        onClick: () => toast.info("Ação cancelada"),
      },
    });
  };

  // Testes de duração
  const testShortDuration = () => {
    toast.success("Notificação rápida (2s)", {
      duration: 2000,
    });
  };

  const testLongDuration = () => {
    toast.info("Notificação longa (10s)", {
      duration: 10000,
    });
  };

  const testInfinite = () => {
    toast.info("Esta notificação fica até você fechar", {
      duration: Infinity,
    });
  };

  // Testes de cenários reais
  const testAddToCart = () => {
    toast.success("Produto adicionado ao carrinho!", {
      description: "Free Fire 100 Diamantes",
      icon: <ShoppingCart className="h-5 w-5" />,
    });
  };

  const testLogin = () => {
    toast.success("Login realizado com sucesso!", {
      description: "Bem-vindo de volta!",
      icon: <CheckCircle2 className="h-5 w-5" />,
    });
  };

  const testOrderCreated = () => {
    toast.success("Pedido criado com sucesso!", {
      description: "Número do pedido: #12345",
      action: {
        label: "Ver pedido",
        onClick: () => toast.info("Abrindo detalhes do pedido..."),
      },
    });
  };

  const testValidationError = () => {
    toast.error("Por favor, preencha todos os campos", {
      description: "Email e senha são obrigatórios",
      icon: <XCircle className="h-5 w-5" />,
    });
  };

  const testFileUpload = () => {
    const uploadToast = toast.loading("Fazendo upload do arquivo...", {
      description: "Por favor, aguarde",
    });

    setTimeout(() => {
      toast.success("Upload concluído!", {
        id: uploadToast,
        description: "Arquivo enviado com sucesso",
        icon: <Download className="h-5 w-5" />,
      });
    }, 3000);
  };

  const testProfileUpdate = () => {
    toast.success("Perfil atualizado com sucesso!", {
      description: "Suas informações foram salvas",
      icon: <Save className="h-5 w-5" />,
    });
  };

  // Teste customizado
  const testCustom = () => {
    toast.success(customMessage, {
      description: customDescription,
      duration: duration,
    });
  };

  // Teste de múltiplas notificações
  const testMultiple = () => {
    toast.success("Primeira notificação");
    setTimeout(() => toast.info("Segunda notificação"), 500);
    setTimeout(() => toast.warning("Terceira notificação"), 1000);
    setTimeout(() => toast.error("Quarta notificação"), 1500);
  };

  // Teste de loading
  const testLoading = () => {
    const loadingToast = toast.loading("Processando...");
    
    setTimeout(() => {
      toast.success("Concluído!", {
        id: loadingToast,
      });
    }, 2000);
  };

  // Teste de promise
  const testPromise = () => {
    const promise = new Promise((resolve) => setTimeout(resolve, 2000));

    toast.promise(promise, {
      loading: "Carregando dados...",
      success: "Dados carregados com sucesso!",
      error: "Erro ao carregar dados",
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-12 bg-muted/30">
        <div className="container max-w-6xl">
          <div className="mb-8">
            <Badge className="mb-4" variant="outline">
              <Bell className="h-3 w-3 mr-1" />
              Página de Teste
            </Badge>
            <h1 className="text-4xl font-bold mb-2">
              Teste de Notificações (Toast)
            </h1>
            <p className="text-muted-foreground text-lg">
              Teste todos os tipos de notificações e cenários do sistema
            </p>
          </div>

          <div className="grid gap-6">
            {/* Testes Básicos */}
            <Card>
              <CardHeader>
                <CardTitle>Tipos Básicos</CardTitle>
                <CardDescription>
                  Teste os quatro tipos principais de notificações
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Button 
                    onClick={testSuccess}
                    className="gap-2"
                    variant="default"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Success
                  </Button>
                  <Button 
                    onClick={testError}
                    className="gap-2"
                    variant="destructive"
                  >
                    <XCircle className="h-4 w-4" />
                    Error
                  </Button>
                  <Button 
                    onClick={testWarning}
                    className="gap-2 bg-yellow-600 hover:bg-yellow-700"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    Warning
                  </Button>
                  <Button 
                    onClick={testInfo}
                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                  >
                    <Info className="h-4 w-4" />
                    Info
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Testes com Descrição */}
            <Card>
              <CardHeader>
                <CardTitle>Com Descrição</CardTitle>
                <CardDescription>
                  Notificações com mensagem principal e descrição adicional
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Button 
                    onClick={testSuccessWithDescription}
                    variant="outline"
                  >
                    Success + Descrição
                  </Button>
                  <Button 
                    onClick={testErrorWithDescription}
                    variant="outline"
                  >
                    Error + Descrição
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Testes com Ações */}
            <Card>
              <CardHeader>
                <CardTitle>Com Ações</CardTitle>
                <CardDescription>
                  Notificações com botões de ação e cancelamento
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Button 
                    onClick={testWithAction}
                    variant="outline"
                  >
                    Com Botão de Ação
                  </Button>
                  <Button 
                    onClick={testWithCancel}
                    variant="outline"
                  >
                    Com Ação e Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Testes de Duração */}
            <Card>
              <CardHeader>
                <CardTitle>Duração</CardTitle>
                <CardDescription>
                  Teste diferentes durações de exibição
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Button 
                    onClick={testShortDuration}
                    variant="outline"
                  >
                    Curta (2s)
                  </Button>
                  <Button 
                    onClick={testLongDuration}
                    variant="outline"
                  >
                    Longa (10s)
                  </Button>
                  <Button 
                    onClick={testInfinite}
                    variant="outline"
                  >
                    Infinita
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Cenários Reais */}
            <Card>
              <CardHeader>
                <CardTitle>Cenários Reais</CardTitle>
                <CardDescription>
                  Simule notificações de situações reais do sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Button 
                    onClick={testAddToCart}
                    variant="outline"
                    className="gap-2"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Adicionar ao Carrinho
                  </Button>
                  <Button 
                    onClick={testLogin}
                    variant="outline"
                    className="gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Login Sucesso
                  </Button>
                  <Button 
                    onClick={testOrderCreated}
                    variant="outline"
                    className="gap-2"
                  >
                    <Send className="h-4 w-4" />
                    Pedido Criado
                  </Button>
                  <Button 
                    onClick={testValidationError}
                    variant="outline"
                    className="gap-2"
                  >
                    <XCircle className="h-4 w-4" />
                    Erro de Validação
                  </Button>
                  <Button 
                    onClick={testFileUpload}
                    variant="outline"
                    className="gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Upload de Arquivo
                  </Button>
                  <Button 
                    onClick={testProfileUpdate}
                    variant="outline"
                    className="gap-2"
                  >
                    <Save className="h-4 w-4" />
                    Atualizar Perfil
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Testes Especiais */}
            <Card>
              <CardHeader>
                <CardTitle>Testes Especiais</CardTitle>
                <CardDescription>
                  Loading, promises e múltiplas notificações
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Button 
                    onClick={testLoading}
                    variant="outline"
                    className="gap-2"
                  >
                    <Loader2 className="h-4 w-4" />
                    Loading
                  </Button>
                  <Button 
                    onClick={testPromise}
                    variant="outline"
                  >
                    Promise
                  </Button>
                  <Button 
                    onClick={testMultiple}
                    variant="outline"
                  >
                    Múltiplas (4x)
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Teste Customizado */}
            <Card>
              <CardHeader>
                <CardTitle>Notificação Customizada</CardTitle>
                <CardDescription>
                  Crie sua própria notificação personalizada
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="message">Mensagem</Label>
                      <Input
                        id="message"
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        placeholder="Digite a mensagem"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Descrição</Label>
                      <Input
                        id="description"
                        value={customDescription}
                        onChange={(e) => setCustomDescription(e.target.value)}
                        placeholder="Digite a descrição"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="duration">Duração (ms)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      placeholder="4000"
                    />
                  </div>
                  <Button onClick={testCustom} className="w-full">
                    Testar Notificação Customizada
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Informações */}
            <Card className="border-blue-200 bg-blue-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-blue-600" />
                  Informações
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <strong>Posição:</strong> As notificações aparecem no canto superior direito
                </p>
                <p>
                  <strong>Duração padrão:</strong> 4 segundos
                </p>
                <p>
                  <strong>Tema:</strong> Adapta-se automaticamente ao tema light/dark
                </p>
                <p>
                  <strong>Empilhamento:</strong> Múltiplas notificações são empilhadas verticalmente
                </p>
                <p>
                  <strong>Fechar:</strong> Clique no X ou aguarde o tempo de duração
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
