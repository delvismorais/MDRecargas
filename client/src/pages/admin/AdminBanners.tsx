import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function AdminBanners() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: "",
    imageUrl: "",
    linkUrl: "",
    description: "",
    order: 0,
  });
  const [uploading, setUploading] = useState(false);

  const { data: banners = [], refetch } = trpc.admin.banners.list.useQuery();
  const createMutation = trpc.admin.banners.create.useMutation();
  const updateMutation = trpc.admin.banners.update.useMutation();
  const deleteMutation = trpc.admin.banners.delete.useMutation();
  const uploadImageMutation = trpc.admin.products.uploadImage.useMutation();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem muito grande! Máximo 5MB");
      return;
    }

    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const fileData = base64.split(",")[1];

        const result = await uploadImageMutation.mutateAsync({
          fileData,
          fileName: file.name,
          mimeType: file.type,
        });

        setFormData({ ...formData, imageUrl: result.url });
        toast.success("Imagem enviada com sucesso!");
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Erro ao enviar imagem");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingBanner) {
        await updateMutation.mutateAsync({
          id: editingBanner.id,
          data: formData,
        });
        toast.success("Banner atualizado!");
      } else {
        await createMutation.mutateAsync(formData);
        toast.success("Banner criado!");
      }
      
      refetch();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Erro ao salvar banner");
    }
  };

  const handleEdit = (banner: any) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl || "",
      description: banner.description || "",
      order: banner.order,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja deletar este banner?")) return;

    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Banner deletado!");
      refetch();
    } catch (error) {
      toast.error("Erro ao deletar banner");
    }
  };

  const toggleActive = async (banner: any) => {
    try {
      await updateMutation.mutateAsync({
        id: banner.id,
        data: { isActive: banner.isActive ? 0 : 1 },
      });
      toast.success(banner.isActive ? "Banner desativado!" : "Banner ativado!");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      imageUrl: "",
      linkUrl: "",
      description: "",
      order: 0,
    });
    setEditingBanner(null);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Gerenciar Banners</h1>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Banner
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingBanner ? "Editar Banner" : "Adicionar Banner"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Título</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="image">Imagem do Banner</Label>
                  <Input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                  {formData.imageUrl && (
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="mt-2 w-full h-48 object-cover rounded"
                    />
                  )}
                </div>

                <div>
                  <Label htmlFor="linkUrl">Link (opcional)</Label>
                  <Input
                    id="linkUrl"
                    type="url"
                    value={formData.linkUrl}
                    onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <Label htmlFor="description">Descrição (opcional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="order">Ordem de Exibição</Label>
                  <Input
                    id="order"
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={uploading || !formData.imageUrl}>
                    {uploading ? "Enviando..." : "Salvar"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          {banners.map((banner: any) => (
            <Card key={banner.id} className="p-4">
              <div className="flex gap-4">
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="w-48 h-32 object-cover rounded"
                />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">{banner.title}</h3>
                  {banner.description && (
                    <p className="text-sm text-muted-foreground mt-1">{banner.description}</p>
                  )}
                  {banner.linkUrl && (
                    <p className="text-sm text-blue-600 mt-1">Link: {banner.linkUrl}</p>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">Ordem: {banner.order}</p>
                  <p className="text-sm mt-1">
                    Status: {banner.isActive ? (
                      <span className="text-green-600">Ativo</span>
                    ) : (
                      <span className="text-red-600">Inativo</span>
                    )}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleActive(banner)}
                  >
                    {banner.isActive ? (
                      <><EyeOff className="h-4 w-4 mr-1" /> Desativar</>
                    ) : (
                      <><Eye className="h-4 w-4 mr-1" /> Ativar</>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(banner)}
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(banner.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Deletar
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {banners.length === 0 && (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Nenhum banner cadastrado ainda.</p>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
