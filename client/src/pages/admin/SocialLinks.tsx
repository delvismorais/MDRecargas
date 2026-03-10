import { useState } from "react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { trpc } from "../lib/trpc";
import { Loader2, Plus, Trash2, Edit2 } from "lucide-react";

export default function SocialLinks() {
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    platform: "",
    url: "",
    icon: "",
  });

  const socialLinksQuery = ((trpc as any).socialLinks?.getAll?.useQuery() || { data: [], isLoading: false, refetch: () => {} }) as any;
  const createMutation = ((trpc as any).socialLinks?.create?.useMutation({
    onSuccess: () => {
      socialLinksQuery.refetch();
      setFormData({ platform: "", url: "", icon: "" });
      toast.success("Rede social adicionada com sucesso!");
    },
  }) || {}) as any;

  const updateMutation = ((trpc as any).socialLinks?.update?.useMutation({
    onSuccess: () => {
      socialLinksQuery.refetch();
      setFormData({ platform: "", url: "", icon: "" });
      setIsEditing(false);
      setEditingId(null);
      toast.success("Rede social atualizada com sucesso!");
    },
  }) || {}) as any;

  const deleteMutation = ((trpc as any).socialLinks?.delete?.useMutation({
    onSuccess: () => {
      socialLinksQuery.refetch();
      toast.success("Rede social removida com sucesso!");
    },
  }) || {}) as any;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.platform || !formData.url) {
      toast.error("Por favor, preencha todos os campos");
      return;
    }

    if (isEditing && editingId) {
      await updateMutation.mutateAsync({
        id: editingId,
        ...formData,
      });
    } else {
      await createMutation.mutateAsync(formData);
    }
  };

  const handleEdit = (item: any) => {
    setFormData({
      platform: item.platform,
      url: item.url,
      icon: item.icon || "",
    });
    setEditingId(item.id);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormData({ platform: "", url: "", icon: "" });
    setIsEditing(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Gerenciar Redes Sociais</h1>
        <p className="text-gray-400 mt-2">Adicione e gerencie os links das redes sociais que aparecem no rodapé</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? "Editar Rede Social" : "Adicionar Nova Rede Social"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="platform">Plataforma</Label>
              <Input
                id="platform"
                placeholder="Ex: Facebook, Instagram, Twitter, YouTube"
                value={formData.platform}
                onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                placeholder="https://..."
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="icon">Ícone (opcional)</Label>
              <Input
                id="icon"
                placeholder="Nome do ícone (ex: facebook, instagram)"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    {isEditing ? "Atualizar" : "Adicionar"}
                  </>
                )}
              </Button>
              {isEditing && (
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Redes Sociais Adicionadas</CardTitle>
        </CardHeader>
        <CardContent>
          {socialLinksQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : socialLinksQuery.data && socialLinksQuery.data.length > 0 ? (
            <div className="space-y-2">
              {socialLinksQuery.data.map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <p className="font-semibold">{item.platform}</p>
                    <p className="text-sm text-gray-400">{item.url}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(item)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteMutation.mutate(item.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">Nenhuma rede social adicionada ainda</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
