import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Loader2, Gamepad2, Plus, Trash2, Edit2, Save, X } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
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
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="container max-w-4xl">
          <h1 className="text-4xl font-bold mb-8">Meu Perfil</h1>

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
        </div>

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
      </main>
      <Footer />
    </div>
  );
}
