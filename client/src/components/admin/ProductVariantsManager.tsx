import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, Check, X, GripVertical, Loader2 } from "lucide-react";
import { formatPrice } from "@/const";

interface ProductVariantsManagerProps {
  productId: number;
}

interface VariantFormData {
  name: string;
  sku: string;
  price: string;
  originalPrice: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
}

const emptyForm: VariantFormData = {
  name: "",
  sku: "",
  price: "",
  originalPrice: "",
  description: "",
  isActive: true,
  sortOrder: "0",
};

export default function ProductVariantsManager({ productId }: ProductVariantsManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<VariantFormData>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: variants = [], refetch, isLoading } = trpc.admin.variants.listByProduct.useQuery(productId);

  const createMutation = trpc.admin.variants.create.useMutation();
  const updateMutation = trpc.admin.variants.update.useMutation();
  const deleteMutation = trpc.admin.variants.delete.useMutation();

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({ ...emptyForm, sortOrder: String(variants.length) });
  };

  const handleEdit = (variant: any) => {
    setEditingId(variant.id);
    setIsAdding(false);
    setFormData({
      name: variant.name,
      sku: variant.sku || "",
      price: (variant.price / 100).toString(),
      originalPrice: variant.originalPrice ? (variant.originalPrice / 100).toString() : "",
      description: variant.description || "",
      isActive: variant.isActive === 1,
      sortOrder: String(variant.sortOrder),
    });
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.price.trim()) {
      toast.error("Nome e preço são obrigatórios.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        productId,
        name: formData.name.trim(),
        sku: formData.sku.trim() || undefined,
        price: Math.round(Number(formData.price) * 100),
        originalPrice: formData.originalPrice ? Math.round(Number(formData.originalPrice) * 100) : undefined,
        description: formData.description.trim() || undefined,
        isActive: formData.isActive ? 1 : 0,
        sortOrder: Number(formData.sortOrder) || 0,
      };

      if (editingId !== null) {
        const { productId: _pid, ...updateData } = payload;
        await updateMutation.mutateAsync({ id: editingId, data: updateData });
        toast.success("Opção atualizada com sucesso!");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Opção adicionada com sucesso!");
      }

      handleCancel();
      refetch();
    } catch (err) {
      toast.error("Erro ao salvar opção.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja remover esta opção?")) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Opção removida.");
      refetch();
    } catch {
      toast.error("Erro ao remover opção.");
    }
  };

  const handleToggleActive = async (variant: any) => {
    try {
      await updateMutation.mutateAsync({
        id: variant.id,
        data: { isActive: variant.isActive === 1 ? 0 : 1 },
      });
      refetch();
    } catch {
      toast.error("Erro ao atualizar estado.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-base">Opções / Variantes do Produto</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Adicione opções como "100 Diamantes", "1 Mês", etc. Cada opção pode ter preço e SKU próprios.
          </p>
        </div>
        {!isAdding && editingId === null && (
          <Button size="sm" variant="outline" onClick={handleAdd} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Adicionar Opção
          </Button>
        )}
      </div>

      {/* Variant list */}
      {isLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground text-sm py-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando opções...
        </div>
      ) : variants.length === 0 && !isAdding ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          Nenhuma opção adicionada. Este produto terá preço único.
          <br />
          Clique em "Adicionar Opção" para criar variantes (ex: 100 Diamantes, 310 Diamantes…).
        </div>
      ) : (
        <div className="space-y-2">
          {variants.map((variant: any) => (
            <div
              key={variant.id}
              className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
                editingId === variant.id ? "border-primary bg-primary/5" : "border-border bg-card"
              }`}
            >
              <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0 cursor-grab" />

              {editingId === variant.id ? (
                <div className="flex-1 space-y-3">
                  <VariantForm
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                    isSubmitting={isSubmitting}
                    isEditing
                  />
                </div>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{variant.name}</span>
                      {variant.sku && (
                        <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                          {variant.sku}
                        </span>
                      )}
                      {variant.isActive === 0 && (
                        <span className="text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded">
                          Inativo
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-sm font-bold text-primary">{formatPrice(variant.price)}</span>
                      {variant.originalPrice && variant.originalPrice > variant.price && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatPrice(variant.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Switch
                      checked={variant.isActive === 1}
                      onCheckedChange={() => handleToggleActive(variant)}
                      className="scale-75"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => handleEdit(variant)}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(variant.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add new variant form */}
      {isAdding && (
        <div className="rounded-lg border border-primary bg-primary/5 p-4">
          <p className="text-sm font-semibold mb-3 text-primary">Nova Opção</p>
          <VariantForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isSubmitting={isSubmitting}
            isEditing={false}
          />
        </div>
      )}
    </div>
  );
}

interface VariantFormProps {
  formData: VariantFormData;
  setFormData: (data: VariantFormData) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
  isEditing: boolean;
}

function VariantForm({ formData, setFormData, onSubmit, onCancel, isSubmitting, isEditing }: VariantFormProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Nome da Opção *</Label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Ex: 100 Diamantes"
            className="h-8 text-sm mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">SKU (opcional)</Label>
          <Input
            value={formData.sku}
            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
            placeholder="Ex: FF-100"
            className="h-8 text-sm mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Preço (Kz) *</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            placeholder="Ex: 1500.00"
            className="h-8 text-sm mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Preço Original (Kz)</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={formData.originalPrice}
            onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
            placeholder="Ex: 2000.00"
            className="h-8 text-sm mt-1"
          />
        </div>
      </div>
      <div>
        <Label className="text-xs">Descrição (opcional)</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Descrição específica desta opção..."
          rows={2}
          className="text-sm mt-1 resize-none"
        />
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            checked={formData.isActive}
            onCheckedChange={(v) => setFormData({ ...formData, isActive: v })}
          />
          <Label className="text-xs">Ativo</Label>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">Ordem:</Label>
          <Input
            type="number"
            min="0"
            value={formData.sortOrder}
            onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
            className="h-7 w-16 text-xs"
          />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button size="sm" onClick={onSubmit} disabled={isSubmitting} className="gap-1.5">
          {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          {isEditing ? "Salvar" : "Adicionar"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} className="gap-1.5">
          <X className="h-3.5 w-3.5" />
          Cancelar
        </Button>
      </div>
    </div>
  );
}
