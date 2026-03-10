import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "..//components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "..//components/ui/card";
import { Input } from "..//components/ui/input";
import { Label } from "..//components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "..//components/ui/tabs";
import { trpc } from "..//lib/trpc";
import { useAuth } from "..//_core/hooks/useAuth";
import { toast } from "sonner";
import { useEffect } from "react";
import { Loader2, Trash2, Plus, Upload, Edit2, FileUp } from "lucide-react";
import Header from "..//components/Header";
import Footer from "..//components/Footer";

export default function Profile() {
  const [, setLocation] = useLocation();
  const { user, loading } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    phone: user?.phone || "",
    deliveryAddress: user?.deliveryAddress || "",
  });

  const profileQuery = trpc.user.profile.useQuery();
  const ordersQuery = trpc.user.orders.useQuery();
  const gameDataQuery = trpc.user.gameData.useQuery();
  const postsQuery = trpc.blog.list.useQuery();
  const updateProfileMutation = trpc.user.updateProfile.useMutation();
  const updateAvatarMutation = trpc.user.updateAvatar.useMutation();
  const addGameDataMutation = trpc.user.addGameData.useMutation();
  const deleteGameDataMutation = trpc.user.deleteGameData.useMutation();
  const [avatarEditMode, setAvatarEditMode] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState((user as any)?.avatarUrl || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const uploadAvatarMutation = trpc.upload.uploadAvatar.useMutation();
  const [showGameDataForm, setShowGameDataForm] = useState(false);
  const [gameDataForm, setGameDataForm] = useState({
    gameType: "",
    gameId: "",
    gameNickname: "",
  });

  useEffect(() => {
    if (profileQuery.data?.avatarUrl) {
      setAvatarUrl(profileQuery.data.avatarUrl);
    }
  }, [profileQuery.data]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  const handleProfileUpdate = async () => {
    try {
      await updateProfileMutation.mutateAsync(formData);
      toast.success("Perfil atualizado com sucesso!");
      setEditMode(false);
      profileQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar perfil");
    }
  };

  const handleDeleteGameData = async (gameDataId: number) => {
    try {
      await deleteGameDataMutation.mutateAsync(gameDataId);
      toast.success("Dados de jogo removidos");
      gameDataQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao remover dados");
    }
  };

  const handleAddGameData = async () => {
    try {
      if (!gameDataForm.gameType || !gameDataForm.gameId) {
        toast.error("Preencha o tipo de jogo e o ID");
        return;
      }
      await addGameDataMutation.mutateAsync(gameDataForm);
      toast.success("Dados de jogo adicionados!");
      setShowGameDataForm(false);
      setGameDataForm({ gameType: "", gameId: "", gameNickname: "" });
      gameDataQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao adicionar dados");
    }
  };

  const totalSpent = ordersQuery.data?.reduce((sum, order) => sum + order.totalAmount, 0) || 0;
  const completedOrders = ordersQuery.data?.filter(o => o.status === "completed").length || 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Minha Conta</h1>

          <Tabs defaultValue="perfil" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="perfil">Perfil</TabsTrigger>
              <TabsTrigger value="criador">Meus Posts</TabsTrigger>
              <TabsTrigger value="jogos">Dados de Jogo</TabsTrigger>
              <TabsTrigger value="pedidos">Meus Pedidos</TabsTrigger>
              <TabsTrigger value="afiliado">Afiliado</TabsTrigger>
            </TabsList>

            {/* Perfil Tab */}
            <TabsContent value="perfil" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Informações Pessoais</CardTitle>
                  <CardDescription>Gerencie suas informações de conta</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {editMode ? (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Primeiro Nome</Label>
                          <Input
                            value={formData.firstName}
                            onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                            placeholder="João"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Último Nome</Label>
                          <Input
                            value={formData.lastName}
                            onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                            placeholder="Silva"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input
                          value={user.email || ""}
                          disabled
                          className="bg-slate-100"
                        />
                        <p className="text-sm text-slate-500">Email não pode ser alterado</p>
                      </div>

                      <div className="space-y-2">
                        <Label>Número de Telefone</Label>
                        <Input
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          placeholder="+244 923 456 789"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Endereço de Entrega</Label>
                        <Input
                          value={formData.deliveryAddress}
                          onChange={(e) => setFormData({...formData, deliveryAddress: e.target.value})}
                          placeholder="Rua, número, bairro, cidade"
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={handleProfileUpdate} disabled={updateProfileMutation.isPending}>
                          {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Salvar Alterações
                        </Button>
                        <Button variant="outline" onClick={() => setEditMode(false)}>
                          Cancelar
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-slate-600">Primeiro Nome</p>
                          <p className="text-lg">{user.firstName || "—"}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-600">Último Nome</p>
                          <p className="text-lg">{user.lastName || "—"}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-medium text-slate-600">Email</p>
                        <p className="text-lg">{user.email}</p>
                      </div>

                      <div>
                        <p className="text-sm font-medium text-slate-600">Número de Telefone</p>
                        <p className="text-lg">{user.phone || "—"}</p>
                      </div>

                      <div>
                        <p className="text-sm font-medium text-slate-600">Endereço de Entrega</p>
                        <p className="text-lg">{user.deliveryAddress || "—"}</p>
                      </div>

                      <Button onClick={() => setEditMode(true)}>
                        Editar Perfil
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Resumo da Conta</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-slate-600">Total Gasto</p>
                    <p className="text-2xl font-bold">{(totalSpent / 100).toFixed(2)} Kz</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Pedidos Concluídos</p>
                    <p className="text-2xl font-bold">{completedOrders}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Total de Pedidos</p>
                    <p className="text-2xl font-bold">{ordersQuery.data?.length || 0}</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Meus Posts Tab */}
            <TabsContent value="criador" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Meus Posts</CardTitle>
                  <CardDescription>Gerencie seus posts no blog</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button className="w-full" onClick={() => setLocation("/blog/enviar")}>
                    <Plus className="mr-2 h-4 w-4" />
                    Criar Novo Post
                  </Button>
                </CardContent>
              </Card>

              {/* Avatar do Criador */}
              <Card>
                <CardHeader>
                  <CardTitle>Foto de Perfil do Criador</CardTitle>
                  <CardDescription>Atualize sua foto de perfil para aparecer nos seus posts</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Avatar"
                        className="w-20 h-20 rounded-full object-cover border-2 border-purple-200"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center text-white font-bold">
                        {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1">
                      {avatarEditMode ? (
                        <div className="space-y-2">
                          <div className="space-y-2">
                            <Label>Fazer upload de imagem</Label>
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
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
                                    const buffer = await avatarFile.arrayBuffer();
                                    const result = await uploadAvatarMutation.mutateAsync({
                                      file: new Uint8Array(buffer) as any,
                                      filename: avatarFile.name,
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
                            }}>
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button onClick={() => setAvatarEditMode(true)} variant="outline">
                          <Edit2 className="mr-2 h-4 w-4" />
                          Editar Foto
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Dados de Jogo Tab */}
            <TabsContent value="jogos" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Meus Dados de Jogo</CardTitle>
                  <CardDescription>Configure seus IDs e nicknames de jogo para compras rápidas</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {gameDataQuery.data && gameDataQuery.data.length > 0 ? (
                    <div className="space-y-3">
                      {gameDataQuery.data.map((gameData) => (
                        <div key={gameData.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div>
                            <p className="font-medium">{gameData.gameType}</p>
                            <p className="text-sm text-slate-600">ID: {gameData.gameId}</p>
                            <p className="text-sm text-slate-600">Nickname: {gameData.gameNickname || "—"}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteGameData(gameData.id)}
                            disabled={deleteGameDataMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600">Nenhum dado de jogo configurado</p>
                  )}
                  
                  {showGameDataForm ? (
                    <div className="space-y-4 p-4 border rounded-lg">
                      <div>
                        <Label>Tipo de Jogo</Label>
                        <Input
                          placeholder="Ex: Free Fire, Delta Force, PUBG"
                          value={gameDataForm.gameType}
                          onChange={(e) => setGameDataForm({ ...gameDataForm, gameType: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>ID do Jogo</Label>
                        <Input
                          placeholder="Seu ID no jogo"
                          value={gameDataForm.gameId}
                          onChange={(e) => setGameDataForm({ ...gameDataForm, gameId: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Nickname (Opcional)</Label>
                        <Input
                          placeholder="Seu nickname no jogo"
                          value={gameDataForm.gameNickname}
                          onChange={(e) => setGameDataForm({ ...gameDataForm, gameNickname: e.target.value })}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handleAddGameData} disabled={addGameDataMutation.isPending}>
                          {addGameDataMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Salvar
                        </Button>
                        <Button variant="outline" onClick={() => {
                          setShowGameDataForm(false);
                          setGameDataForm({ gameType: "", gameId: "", gameNickname: "" });
                        }}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button className="w-full" variant="outline" onClick={() => setShowGameDataForm(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Adicionar Novo Jogo
                    </Button>
                  )}
                </CardContent>
              </Card>
            </TabsContent>            {/* Afiliado Tab */}
            <TabsContent value="afiliado" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Sistema de Afiliados</CardTitle>
                  <CardDescription>Acesse seu painel para ver ganhos e links</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800 mb-4">
                      Como afiliado, você ganha 10% de comissão por cada venda concluída através do seu link ou código.
                    </p>
                    <Button onClick={() => setLocation("/afiliados")} className="w-full">
                      Acessar Painel de Afiliado
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Meus Pedidos Tab */}
            <TabsContent value="pedidos" className="space-y-6">            <Card>
                <CardHeader>
                  <CardTitle>Histórico de Pedidos</CardTitle>
                  <CardDescription>Acompanhe todos os seus pedidos</CardDescription>
                </CardHeader>
                <CardContent>
                  {ordersQuery.data && ordersQuery.data.length > 0 ? (
                    <div className="space-y-3">
                      {ordersQuery.data.map((order) => (
                        <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50">
                          <div className="flex-1">
                            <p className="font-medium">Pedido #{order.orderNumber}</p>
                            <p className="text-sm text-slate-600">Status: {order.status}</p>
                            <p className="text-sm text-slate-600">{new Date(order.createdAt).toLocaleDateString('pt-AO')}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{(order.totalAmount / 100).toFixed(2)} Kz</p>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              order.status === 'completed' ? 'bg-green-100 text-green-800' :
                              order.status === 'paid' ? 'bg-blue-100 text-blue-800' :
                              order.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-slate-100 text-slate-800'
                            }`}>
                              {order.status === 'completed' ? 'Concluído' :
                               order.status === 'paid' ? 'Pago' :
                               order.status === 'processing' ? 'Processando' :
                               'Pendente'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-8">Você ainda não fez nenhum pedido</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
}
