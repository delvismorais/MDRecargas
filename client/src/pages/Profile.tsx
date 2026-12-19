import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import Footer from "@/components/Footer";
import { Loader2, Gamepad2, Plus, Trash2, Edit2, Save, X, ShoppingBag, BookOpen, Users, TrendingUp, Heart } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Função auxiliar para formatar preço
const formatPrice = (price: number) => {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
  }).format(price / 100);
};

// Mapa de cores para status de pedidos
const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  refunded: "bg-gray-100 text-gray-800",
};

const statusLabels: Record<string, string> = {
  pending: "Pendente",
  paid: "Pago",
  processing: "Processando",
  completed: "Concluído",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const profileQuery = trpc.user.profile.useQuery();
  const updateProfileMutation = trpc.user.updateProfile.useMutation();
  const updateAvatarMutation = trpc.user.updateAvatar.useMutation();
  const gameDataQuery = trpc.user.gameData.useQuery();
  const addGameDataMutation = trpc.user.addGameData.useMutation();
  const updateGameDataMutation = trpc.user.updateGameData.useMutation();
  const deleteGameDataMutation = trpc.user.deleteGameData.useMutation();
  const ordersQuery = trpc.user.orders.useQuery();
  const favoriteProductsQuery = trpc.favorites.list.useQuery(undefined, { enabled: isAuthenticated });
  const affiliateStatsQuery = trpc.user.affiliate.stats.useQuery();
  const blogPostsQuery = trpc.blog.list.useQuery();
  
  const [avatarEditMode, setAvatarEditMode] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState((user as any)?.avatarUrl || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const uploadAvatarMutation = trpc.upload.uploadImage.useMutation();
  const [showGameDataForm, setShowGameDataForm] = useState(false);
  const [gameDataForm, setGameDataForm] = useState({
    gameType: "",
    gameId: "",
    gameNickname: "",
    isDefault: 0,
  });
  const [editingGameDataId, setEditingGameDataId] = useState<number | null>(null);

  useEffect(() => {
    if (profileQuery.data?.avatarUrl) {
      setAvatarUrl(profileQuery.data.avatarUrl);
    }
  }, [profileQuery.data]);

  const handleProfileUpdate = async () => {
    if (!profileQuery.data) return;
    try {
      const formData = {
        firstName: profileQuery.data.firstName,
        lastName: profileQuery.data.lastName,
        phone: profileQuery.data.phone,
        deliveryAddress: profileQuery.data.deliveryAddress,
        creatorName: profileQuery.data.creatorName?.trim() || undefined,
        creatorAvatarUrl: profileQuery.data.creatorAvatarUrl?.trim() || undefined,
      };
      await updateProfileMutation.mutateAsync(formData);
      toast.success("Perfil atualizado com sucesso!");
      profileQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar perfil");
    }
  };

  const handleAddOrUpdateGameData = async () => {
    try {
      if (editingGameDataId) {
        await updateGameDataMutation.mutateAsync({
          gameDataId: editingGameDataId,
          ...gameDataForm,
        });
        toast.success("Dados do jogo atualizados!");
      } else {
        await addGameDataMutation.mutateAsync(gameDataForm);
        toast.success("Dados do jogo adicionados!");
      }
      gameDataQuery.refetch();
      setShowGameDataForm(false);
      setGameDataForm({
        gameType: "",
        gameId: "",
        gameNickname: "",
        isDefault: 0,
      });
      setEditingGameDataId(null);
    } catch (error: any) {
      toast.error(error.message || "Erro ao salvar dados do jogo");
    }
  };

  const handleEditGameData = (data: any) => {
    setGameDataForm({
      gameType: data.gameType,
      gameId: data.gameId,
      gameNickname: data.gameNickname || "",
      isDefault: data.isDefault,
    });
    setEditingGameDataId(data.id);
    setShowGameDataForm(true);
  };

  const handleDeleteGameData = async (id: number) => {
    if (confirm("Tem certeza que deseja remover estes dados de jogo?")) {
      try {
        await deleteGameDataMutation.mutateAsync(id);
        toast.success("Dados do jogo removidos!");
        gameDataQuery.refetch();
      } catch (error: any) {
        toast.error(error.message || "Erro ao remover dados do jogo");
      }
    }
  };

  // Filtrar posts do usuário atual
  const userPosts = blogPostsQuery.data?.filter((post: any) => {
    if (post.authorUserId && profileQuery.data?.id) return post.authorUserId === profileQuery.data.id;
    const authorName = post.author?.split('(')[0].trim();
    const userName = `${profileQuery.data?.firstName} ${profileQuery.data?.lastName}`.trim();
    return authorName === userName || authorName === profileQuery.data?.creatorName;
  }) || [];

  if (!isAuthenticated) {
    return (
      <div className="md-legacy-page md-profile-page min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-12 text-center">
              <p className="text-lg mb-4">Você precisa estar logado para ver seu perfil.</p>
              <Button onClick={() => setLocation("/login")}>Fazer Login</Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="md-legacy-page md-profile-page min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 md-page-wrap">
        <div className="container max-w-6xl">
          <header className="mb-8 animate-fade-in sm:mb-10">
            <p className="md-section-kicker">Área do cliente</p>
            <h1 className="md-section-title">Meu Perfil</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Gerencie os seus dados, IDs de jogo, pedidos, conteúdo e benefícios em um só lugar.</p>
          </header>

          <Tabs defaultValue="perfil" className="w-full">
            <TabsList className="grid w-full grid-cols-2 gap-1 mb-8 sm:grid-cols-5">
              <TabsTrigger value="perfil">Perfil</TabsTrigger>
              <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
              <TabsTrigger value="favoritos">Favoritos</TabsTrigger>
              <TabsTrigger value="criador">Criador</TabsTrigger>
              <TabsTrigger value="afiliado">Afiliado</TabsTrigger>
            </TabsList>

            {/* TAB: PERFIL */}
            <TabsContent value="perfil" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Informações Pessoais */}
                <Card>
                  <CardHeader>
                    <CardTitle>Informações Pessoais</CardTitle>
                    <CardDescription>Gerencie suas informações de perfil.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <Avatar className="w-24 h-24">
                          <AvatarImage src={avatarUrl || "https://github.com/shadcn.png"} alt="Avatar" />
                          <AvatarFallback>{user?.name?.[0] || "U"}</AvatarFallback>
                        </Avatar>
                        <Button
                          variant="outline"
                          size="icon"
                          className="absolute bottom-0 right-0 rounded-full w-8 h-8"
                          onClick={() => setAvatarEditMode(!avatarEditMode)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div>
                        <p className="text-lg font-semibold">{profileQuery.data?.firstName} {profileQuery.data?.lastName}</p>
                        <p className="text-sm text-muted-foreground">{profileQuery.data?.email}</p>
                      </div>
                    </div>

                    {avatarEditMode && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Fazer upload de imagem</Label>
                          <Input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (file.size > 5 * 1024 * 1024) { toast.error("A imagem deve ter no máximo 5 MB."); return; }
                                setAvatarFile(file);
                                const reader = new FileReader();
                                reader.onload = (e) => {
                                  setAvatarUrl(e.target?.result as string);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Ou cole uma URL:
                        </div>
                        <Input
                          placeholder="Cole a URL da imagem"
                          value={typeof avatarUrl === 'string' && !avatarUrl.startsWith('data:') ? avatarUrl : ''}
                          onChange={(e) => {
                            setAvatarFile(null);
                            setAvatarUrl(e.target.value);
                          }}
                        />
                        <div className="flex gap-2">
                          <Button
                            onClick={async () => {
                              try {
                                if (avatarFile) {
                                  const reader = new FileReader();
                                  reader.readAsDataURL(avatarFile);
                                  const fileData = await new Promise<string>((resolve, reject) => {
                                    reader.onload = () => resolve(reader.result as string);
                                    reader.onerror = (error) => reject(error);
                                  });

                                  const base64Data = fileData.split(",")[1];

                                  const result = await uploadAvatarMutation.mutateAsync({
                                    fileData: base64Data,
                                    fileName: avatarFile.name,
                                    mimeType: avatarFile.type,
                                  });
                                  setAvatarUrl(result.url);
                                } else if (avatarUrl && !avatarUrl.startsWith('data:')) {
                                  await updateAvatarMutation.mutateAsync({ avatarUrl });
                                }
                                toast.success("Foto de perfil atualizada!");
                                setAvatarEditMode(false);
                                setAvatarFile(null);
                                profileQuery.refetch();
                              } catch (error: any) {
                                toast.error(error.message || "Erro ao atualizar foto");
                              }
                            }}
                            disabled={updateAvatarMutation.isPending || uploadAvatarMutation.isPending}
                          >
                            {(updateAvatarMutation.isPending || uploadAvatarMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salvar
                          </Button>
                          <Button variant="outline" onClick={() => {
                            setAvatarEditMode(false);
                            setAvatarFile(null);
                            if (profileQuery.data?.avatarUrl) {
                              setAvatarUrl(profileQuery.data.avatarUrl);
                            } else {
                              setAvatarUrl("");
                            }
                          }}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <Label htmlFor="firstName">Primeiro Nome</Label>
                        <Input
                          id="firstName"
                          value={profileQuery.data?.firstName || ""}
                          onChange={(e) => profileQuery.data && (profileQuery.data.firstName = e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Último Nome</Label>
                        <Input
                          id="lastName"
                          value={profileQuery.data?.lastName || ""}
                          onChange={(e) => profileQuery.data && (profileQuery.data.lastName = e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone">Telefone</Label>
                        <Input
                          id="phone"
                          value={profileQuery.data?.phone || ""}
                          onChange={(e) => profileQuery.data && (profileQuery.data.phone = e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="deliveryAddress">Endereço de Entrega</Label>
                        <Input
                          id="deliveryAddress"
                          value={profileQuery.data?.deliveryAddress || ""}
                          onChange={(e) => profileQuery.data && (profileQuery.data.deliveryAddress = e.target.value)}
                        />
                      </div>
                    </div>
                    <Button onClick={handleProfileUpdate} disabled={updateProfileMutation.isPending}>
                      {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Salvar Alterações
                    </Button>
                  </CardContent>
                </Card>

                {/* Dados de Jogos */}
                <Card>
                  <CardHeader>
                    <CardTitle>Dados de Jogos</CardTitle>
                    <CardDescription>Gerencie seus IDs e nicks de jogos.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {gameDataQuery.data?.length === 0 && (
                      <p className="text-muted-foreground">Nenhum dado de jogo adicionado ainda.</p>
                    )}
                    {gameDataQuery.data?.map((data) => (
                      <div key={data.id} className="flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0">
                        <div>
                          <p className="font-medium">{data.gameType}: {data.gameId} ({data.gameNickname})</p>
                          {data.isDefault === 1 && <span className="text-xs text-green-600">Padrão</span>}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="icon" onClick={() => handleEditGameData(data)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={() => handleDeleteGameData(data.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Button onClick={() => setShowGameDataForm(true)}>
                      <Plus className="mr-2 h-4 w-4" /> Adicionar Dados de Jogo
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Resumo de Atividades */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Resumo de Atividades
                  </CardTitle>
                  <CardDescription>Seu histórico de atividades recentes</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <p className="text-sm text-muted-foreground">Total de Pedidos</p>
                      <p className="text-2xl font-bold text-blue-600">{ordersQuery.data?.length || 0}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <p className="text-sm text-muted-foreground">Pedidos Concluídos</p>
                      <p className="text-2xl font-bold text-green-600">
                        {ordersQuery.data?.filter((o: any) => o.status === "completed").length || 0}
                      </p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                      <p className="text-sm text-muted-foreground">Dados de Jogos</p>
                      <p className="text-2xl font-bold text-purple-600">{gameDataQuery.data?.length || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: FAVORITOS */}
            <TabsContent value="favoritos" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Heart className="h-5 w-5 text-[#ee3c2d]" /> Meus Favoritos</CardTitle>
                  <CardDescription>Produtos que você guardou para voltar a comprar quando quiser.</CardDescription>
                </CardHeader>
                <CardContent>
                  {favoriteProductsQuery.isLoading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div> : favoriteProductsQuery.data?.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{favoriteProductsQuery.data.map((product: any) => <ProductCard key={product.id} id={product.id} name={product.name} slug={product.slug} price={product.price} originalPrice={product.originalPrice} imageUrl={product.imageUrl} bonus={product.bonus} shortDescription={product.shortDescription} isFeatured={product.isFeatured} salesCount={product.salesCount} />)}</div> : <div className="py-12 text-center"><Heart className="mx-auto h-12 w-12 text-[#ee3c2d]/35" /><p className="mt-4 text-sm text-muted-foreground">Ainda não há produtos favoritos.</p><Button className="mt-5" onClick={() => setLocation("/produtos")}>Explorar recargas</Button></div>}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: PEDIDOS */}
            <TabsContent value="pedidos" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5" />
                    Meus Pedidos
                  </CardTitle>
                  <CardDescription>Histórico de compras e pedidos</CardDescription>
                </CardHeader>
                <CardContent>
                  {ordersQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : ordersQuery.data && ordersQuery.data.length > 0 ? (
                    <div className="space-y-4">
                      {ordersQuery.data.map((order: any) => (
                        <div key={order.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="font-bold text-lg">{order.orderNumber}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(order.createdAt).toLocaleDateString("pt-AO")}
                              </p>
                              <p className="text-xs text-muted-foreground">Telefone: {order.customerPhone || "Não informado"}</p>
                            </div>
                            <Badge className={statusColors[order.status] || "bg-gray-100"}>
                              {statusLabels[order.status] || order.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Valor Total</p>
                              <p className="font-semibold">{formatPrice(order.totalAmount)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Itens</p>
                              <p className="font-semibold">{order.items?.length || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Método de Pagamento</p>
                              <p className="font-semibold capitalize">{order.paymentMethod?.replace('_', ' ')}</p>
                            </div>
                            <div className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setLocation(`/pedido/${encodeURIComponent(order.orderNumber)}?trackingToken=${encodeURIComponent(order.trackingToken || "")}`)}
                              >
                                Acompanhar
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                      <p className="text-muted-foreground">Você ainda não fez nenhum pedido.</p>
                      <Button className="mt-4" onClick={() => setLocation("/produtos")}>
                        Fazer Compras
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: CRIADOR */}
            <TabsContent value="criador" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" /> Identidade pública</CardTitle>
                  <CardDescription>Personalize como aparece no blog. Sem avatar próprio, o avatar geral do seu perfil será sincronizado.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={profileQuery.data?.creatorAvatarUrl || profileQuery.data?.avatarUrl || ""} alt="Avatar público" />
                      <AvatarFallback>{(profileQuery.data?.creatorName || profileQuery.data?.firstName || "C").slice(0, 1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <p className="text-sm text-muted-foreground">A alteração da foto geral no separador Perfil atualiza automaticamente o criador quando não houver uma foto pública personalizada.</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label htmlFor="creatorName">Nome público do criador</Label>
                      <Input id="creatorName" value={profileQuery.data?.creatorName || ""} placeholder={`${profileQuery.data?.firstName || "Seu"} ${profileQuery.data?.lastName || "nome"}`} onChange={(e) => profileQuery.data && (profileQuery.data.creatorName = e.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor="creatorAvatarUrl">URL da foto pública (opcional)</Label>
                      <Input id="creatorAvatarUrl" type="url" value={profileQuery.data?.creatorAvatarUrl || ""} placeholder="https://..." onChange={(e) => profileQuery.data && (profileQuery.data.creatorAvatarUrl = e.target.value)} />
                    </div>
                  </div>
                  <Button onClick={handleProfileUpdate} disabled={updateProfileMutation.isPending}>
                    {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar identidade do criador
                  </Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Meus Posts de Blog
                  </CardTitle>
                  <CardDescription>Gerencie seus artigos e conteúdo publicado</CardDescription>
                </CardHeader>
                <CardContent>
                  {blogPostsQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : userPosts.length > 0 ? (
                    <div className="space-y-4">
                      {userPosts.map((post: any) => (
                        <div key={post.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <p className="font-bold text-lg">{post.title}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(post.createdAt).toLocaleDateString("pt-AO")}
                              </p>
                            </div>
                            <Badge variant={post.isPublished ? "default" : "secondary"}>
                              {post.isPublished ? "Publicado" : "Pendente"}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                            <div>
                              <p className="text-muted-foreground">Visualizações</p>
                              <p className="font-semibold">{post.viewCount || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Curtidas</p>
                              <p className="font-semibold">{post.likeCount || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Categoria</p>
                              <p className="font-semibold">{post.category || "Sem categoria"}</p>
                            </div>
                            <div className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setLocation(`/blog/post/${post.slug}`)}
                              >
                                Ver
                              </Button>
                            </div>
                          </div>
                          {post.excerpt && (
                            <p className="text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                      <p className="text-muted-foreground">Você ainda não publicou nenhum artigo.</p>
                      <Button className="mt-4" onClick={() => setLocation("/blog/enviar")}>
                        Enviar Artigo
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: AFILIADO */}
            <TabsContent value="afiliado" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Painel de Afiliado
                  </CardTitle>
                  <CardDescription>Gerencie seu programa de afiliação</CardDescription>
                </CardHeader>
                <CardContent>
                  {affiliateStatsQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <p className="text-sm text-muted-foreground">Saldo Disponível</p>
                          <p className="text-2xl font-bold text-green-600">
                            {formatPrice(affiliateStatsQuery.data?.balance || 0)}
                          </p>
                        </div>
                        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                          <p className="text-sm text-muted-foreground">Pontos disponíveis</p>
                          <p className="text-2xl font-bold text-amber-600">
                            {(user as any)?.points || 0}
                          </p>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <p className="text-sm text-muted-foreground">Total Ganho</p>
                          <p className="text-2xl font-bold text-blue-600">
                            {formatPrice(affiliateStatsQuery.data?.totalEarned || 0)}
                          </p>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <p className="text-sm text-muted-foreground">Comissões Pendentes</p>
                          <p className="text-2xl font-bold text-purple-600">
                            {formatPrice(affiliateStatsQuery.data?.pendingCommissions || 0)}
                          </p>
                        </div>
                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                          <p className="text-sm text-muted-foreground">Seu Código</p>
                          <p className="text-xl font-bold text-orange-600 font-mono">
                            {affiliateStatsQuery.data?.affiliateCode || "N/A"}
                          </p>
                        </div>
                      </div>

                      <div className="border-t pt-6">
                        <Button
                          className="w-full"
                          onClick={() => setLocation("/afiliados")}
                        >
                          Acessar Painel Completo de Afiliado
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Modal para Adicionar/Editar Dados de Jogo */}
      <Dialog open={showGameDataForm} onOpenChange={setShowGameDataForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingGameDataId ? "Editar Dados de Jogo" : "Adicionar Dados de Jogo"}</DialogTitle>
            <DialogDescription>
              Preencha os detalhes do seu jogo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="gameType" className="text-right">Tipo de Jogo</Label>
              <Input
                id="gameType"
                value={gameDataForm.gameType}
                onChange={(e) => setGameDataForm({ ...gameDataForm, gameType: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="gameId" className="text-right">ID do Jogo</Label>
              <Input
                id="gameId"
                value={gameDataForm.gameId}
                onChange={(e) => setGameDataForm({ ...gameDataForm, gameId: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="gameNickname" className="text-right">Nickname</Label>
              <Input
                id="gameNickname"
                value={gameDataForm.gameNickname}
                onChange={(e) => setGameDataForm({ ...gameDataForm, gameNickname: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="isDefault" className="text-right">Padrão</Label>
              <input
                type="checkbox"
                id="isDefault"
                checked={gameDataForm.isDefault === 1}
                onChange={(e) => setGameDataForm({ ...gameDataForm, isDefault: e.target.checked ? 1 : 0 })}
                className="col-span-3 w-4 h-4"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowGameDataForm(false)} variant="outline">Cancelar</Button>
            <Button onClick={handleAddOrUpdateGameData}>
              {addGameDataMutation.isPending || updateGameDataMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
