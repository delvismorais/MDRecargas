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

export default function AdminPopups() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPopup, setEditingPopup] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageUrl: "",
    linkUrl: "",
  });
  const [uploading, setUploading] = useState(false);

  const { data: popups = [], refetch } = trpc.admin.popups.list.useQuery();
  const createMutation = trpc.admin.popups.create.useMutation();
  const updateMutation = trpc.admin.popups.update.useMutation();
  const deleteMutation = trpc.admin.popups.delete.useMutation();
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
      if (editingPopup) {
        await updateMutation.mutateAsync({
          id: editingPopup.id,
          data: formData,
        });
        toast.success("Popup atualizado!");
      } else {
        await createMutation.mutateAsync({
          ...formData,
          isActive: 1,
        });
        toast.success("Popup criado!");
      }
      
      refetch();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Erro ao salvar popup");
    }
  };

  const handleEdit = (popup: any) => {
    setEditingPopup(popup);
    setFormData({
      title: popup.title,
      description: popup.description || "",
      imageUrl: popup.imageUrl,
      linkUrl: popup.linkUrl || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja deletar este popup?")) return;

    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Popup deletado!");
      refetch();
    } catch (error) {
      toast.error("Erro ao deletar popup");
    }
  };

  const toggleActive = async (popup: any) => {
    try {
      await updateMutation.mutateAsync({
        id: popup.id,
        data: { isActive: popup.isActive ? 0 : 1 },
      });
      toast.success(popup.isActive ? "Popup desativado!" : "Popup ativado!");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      imageUrl: "",
      linkUrl: "",
    });
    setEditingPopup(null);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Gerenciar Popups</h1>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Popup
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingPopup ? "Editar Popup" : "Adicionar Popup"}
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
                  <Label htmlFor="image">Imagem do Popup</Label>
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
                  <Label htmlFor="description">Descrição (opcional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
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
          {popups.map((popup: any) => (
            <Card key={popup.id} className="p-4">
              <div className="flex gap-4">
                <img
                  src={popup.imageUrl}
                  alt={popup.title}
                  className="w-48 h-32 object-cover rounded"
                />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">{popup.title}</h3>
                  {popup.description && (
                    <p className="text-sm text-muted-foreground mt-1">{popup.description}</p>
                  )}
                  {popup.linkUrl && (
                    <p className="text-sm text-blue-600 mt-1">Link: {popup.linkUrl}</p>
                  )}
                  <p className="text-sm mt-1">
                    Status: {popup.isActive ? (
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
                    onClick={() => toggleActive(popup)}
                  >
                    {popup.isActive ? (
                      <><EyeOff className="h-4 w-4 mr-1" /> Desativar</>
                    ) : (
                      <><Eye className="h-4 w-4 mr-1" /> Ativar</>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(popup)}
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(popup.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Deletar
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {popups.length === 0 && (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Nenhum popup cadastrado ainda.</p>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
