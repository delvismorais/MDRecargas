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

export default function AdminCategories() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    isActive: 1,
    showOnHome: 1,
  });
  const [uploading, setUploading] = useState(false);

  const { data: categories = [], refetch } = trpc.admin.categories.list.useQuery();
  const createMutation = trpc.admin.categories.create.useMutation();
  const updateMutation = trpc.admin.categories.update.useMutation();
  const deleteMutation = trpc.admin.categories.delete.useMutation();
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
	      const submissionData = {
	        ...formData,
	        isActive: Number(formData.isActive),
	        showOnHome: Number(formData.showOnHome ?? 1),
	      };
	
	      if (editingCategory) {
	        await updateMutation.mutateAsync({
	          id: editingCategory.id,
	          data: submissionData,
	        });
	        toast.success("Categoria atualizada!");
	      } else {
	        await createMutation.mutateAsync(submissionData);
	        toast.success("Categoria criada!");
	      }
      
      refetch();
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Erro ao salvar categoria");
    }
  };

  const handleEdit = (category: any) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      imageUrl: category.imageUrl || "",
      isActive: category.isActive,
      showOnHome: category.showOnHome ?? 1,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja deletar esta categoria?")) return;

    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Categoria deletada!");
      refetch();
    } catch (error) {
      toast.error("Erro ao deletar categoria");
    }
  };

  const toggleActive = async (category: any) => {
    try {
      await updateMutation.mutateAsync({
        id: category.id,
        data: { isActive: category.isActive ? 0 : 1 },
      });
      toast.success(category.isActive ? "Categoria desativada!" : "Categoria ativada!");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      isActive: 1,
      showOnHome: 1,
    });
    setEditingCategory(null);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Gerenciar Categorias</h1>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Categoria
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingCategory ? "Editar Categoria" : "Adicionar Categoria"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="image">Imagem da Categoria</Label>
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
                  />
                </div>

                <div className="flex flex-col gap-4 p-3 border rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive === 1}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked ? 1 : 0 })}
                      className="rounded"
                    />
                    <Label htmlFor="isActive" className="cursor-pointer font-medium">
                      Ativar Categoria (Exibir no site)
                    </Label>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="showOnHome"
                      checked={formData.showOnHome === 1}
                      onChange={(e) => setFormData({ ...formData, showOnHome: e.target.checked ? 1 : 0 })}
                      className="rounded"
                    />
                    <Label htmlFor="showOnHome" className="cursor-pointer font-medium">
                      Exibir na Página Inicial
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground ml-6">
                    Se desmarcado, a categoria ainda funcionará nos produtos, mas não aparecerá na lista da home.
                  </p>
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
                  <Button type="submit" disabled={uploading || (!editingCategory && !formData.imageUrl)}>
                    {uploading ? "Enviando..." : "Salvar"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((category: any) => (
            <Card key={category.id} className="p-4">
              <img
                src={category.imageUrl}
                alt={category.name}
                className="w-full h-40 object-cover rounded mb-4"
              />
              <h3 className="text-lg font-semibold">{category.name}</h3>
              {category.description && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{category.description}</p>
              )}
              <p className="text-sm text-muted-foreground mt-2">Slug: {category.slug}</p>
              <div className="space-y-1 mt-2">
                <p className="text-sm">
                  Status: {category.isActive ? (
                    <span className="text-green-600 font-medium">Ativa</span>
                  ) : (
                    <span className="text-red-600 font-medium">Inativa</span>
                  )}
                </p>
                <p className="text-sm">
                  Página Inicial: {category.showOnHome !== 0 ? (
                    <span className="text-blue-600 font-medium">Visível</span>
                  ) : (
                    <span className="text-orange-600 font-medium">Oculta</span>
                  )}
                </p>
              </div>
              <div className="flex flex-col gap-2 mt-4">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(category)}
                >
                  {category.isActive ? (
                    <><EyeOff className="h-4 w-4 mr-1" /> Desativar</>
                  ) : (
                    <><Eye className="h-4 w-4 mr-1" /> Ativar</>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleEdit(category)}
                >
                  <Pencil className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDelete(category.id)}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Deletar
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {categories.length === 0 && (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Nenhuma categoria cadastrada ainda.</p>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
