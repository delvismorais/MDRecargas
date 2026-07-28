/**
 * ProductVariantsManager — Etapa 3
 * Sistema completo de gestão de variantes:
 *  - Importação em massa via texto (separadores: | - : ;)
 *  - Pesquisa/filtro em tempo real
 *  - Seleção múltipla com checkbox
 *  - Remoção em massa
 *  - Duplicar variante
 *  - Edição inline
 *  - Ordenação por nome/preço
 */
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  Search,
  Upload,
  Copy,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";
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

/**
 * Parse a raw text block into variant rows.
 * Supported formats (one variant per line):
 *   name | price | originalPrice | sku
 *   name - price - originalPrice
 *   name : price
 *   name ; price
 *   name price  (space-separated, price is last token that looks like a number)
 */
function parseVariantText(text: string): Array<{ name: string; price: number; originalPrice?: number; sku?: string }> {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const results: Array<{ name: string; price: number; originalPrice?: number; sku?: string }> = [];

  for (const line of lines) {
    let parts: string[] = [];
    if (line.includes("|")) {
      parts = line.split("|").map((p) => p.trim());
    } else if (line.includes(";")) {
      parts = line.split(";").map((p) => p.trim());
    } else if (line.includes(":")) {
      parts = line.split(":").map((p) => p.trim());
    } else if (line.includes(" - ")) {
      parts = line.split(" - ").map((p) => p.trim());
    } else {
      const tokens = line.split(/\s+/);
      const lastToken = tokens[tokens.length - 1];
      if (tokens.length >= 2 && /^[\d.,]+$/.test(lastToken)) {
        parts = [tokens.slice(0, -1).join(" "), lastToken];
      } else {
        continue;
      }
    }

    if (parts.length < 2) continue;

    const name = parts[0];
    const priceRaw = parts[1]?.replace(/[^\d.,]/g, "").replace(",", ".");
    const price = parseFloat(priceRaw);
    if (!name || isNaN(price) || price <= 0) continue;

    const originalPriceRaw = parts[2]?.replace(/[^\d.,]/g, "").replace(",", ".");
    const originalPrice = originalPriceRaw ? parseFloat(originalPriceRaw) : undefined;
    const sku = parts[3] || undefined;

    results.push({
      name,
      price: Math.round(price * 100),
      originalPrice: originalPrice ? Math.round(originalPrice * 100) : undefined,
      sku,
    });
  }

  return results;
}

export default function ProductVariantsManager({ productId }: ProductVariantsManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<VariantFormData>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importPreview, setImportPreview] = useState<ReturnType<typeof parseVariantText>>([]);
  const [isImporting, setIsImporting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [sortField, setSortField] = useState<"name" | "price" | "sortOrder">("sortOrder");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const { data: variants = [], refetch, isLoading } = trpc.admin.variants.listByProduct.useQuery(productId);
  const createMutation = trpc.admin.variants.create.useMutation();
  const updateMutation = trpc.admin.variants.update.useMutation();
  const deleteMutation = trpc.admin.variants.delete.useMutation();
  const createBatchMutation = trpc.admin.variants.createBatch.useMutation();
  const deleteManyMutation = trpc.admin.variants.deleteMany.useMutation();

  const displayVariants = useMemo(() => {
    let list = [...variants];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          (v.sku && v.sku.toLowerCase().includes(q)) ||
          (v.description && v.description.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "price") cmp = a.price - b.price;
      else cmp = a.sortOrder - b.sortOrder;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [variants, searchQuery, sortField, sortDir]);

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

  const handleDuplicate = async (variant: any) => {
    try {
      await createMutation.mutateAsync({
        productId,
        name: `${variant.name} (cópia)`,
        sku: variant.sku ? `${variant.sku}-copy` : undefined,
        price: variant.price,
        originalPrice: variant.originalPrice || undefined,
        description: variant.description || undefined,
        isActive: variant.isActive,
        sortOrder: variants.length,
      });
      toast.success("Variante duplicada!");
      refetch();
    } catch {
      toast.error("Erro ao duplicar variante.");
    }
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
    } catch {
      toast.error("Erro ao salvar opção.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja remover esta opção?")) return;
    try {
      await deleteMutation.mutateAsync(id);
      setSelectedIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
      toast.success("Opção removida.");
      refetch();
    } catch {
      toast.error("Erro ao remover opção.");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Remover ${selectedIds.size} opção(ões) selecionada(s)?`)) return;
    try {
      await deleteManyMutation.mutateAsync(Array.from(selectedIds));
      setSelectedIds(new Set());
      toast.success(`${selectedIds.size} opção(ões) removida(s).`);
      refetch();
    } catch {
      toast.error("Erro ao remover opções.");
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
      toast.error("Erro ao alterar status.");
    }
  };

  const handleImportTextChange = (text: string) => {
    setImportText(text);
    setImportPreview(parseVariantText(text));
  };

  const handleImportConfirm = async () => {
    if (importPreview.length === 0) {
      toast.error("Nenhuma variante válida encontrada.");
      return;
    }
    setIsImporting(true);
    try {
      const startOrder = variants.length;
      const rows = importPreview.map((v, i) => ({
        name: v.name,
        sku: v.sku,
        price: v.price,
        originalPrice: v.originalPrice,
        isActive: 1 as const,
        sortOrder: startOrder + i,
      }));
      const result = await createBatchMutation.mutateAsync({ productId, variants: rows });
      toast.success(`${result.count} variante(s) importada(s) com sucesso!`);
      setImportText("");
      setImportPreview([]);
      setShowImport(false);
      refetch();
    } catch {
      toast.error("Erro ao importar variantes.");
    } finally {
      setIsImporting(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === displayVariants.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayVariants.map((v) => v.id)));
    }
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return null;
    return sortDir === "asc" ? <ChevronUp className="h-3 w-3 inline ml-0.5" /> : <ChevronDown className="h-3 w-3 inline ml-0.5" />;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Opções / Variantes</h3>
          <Badge variant="secondary" className="text-xs">{variants.length}</Badge>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {selectedIds.size > 0 && (
            <Button
              size="sm"
              variant="destructive"
              className="gap-1.5 h-8 text-xs"
              onClick={handleDeleteSelected}
              disabled={deleteManyMutation.isPending}
            >
              {deleteManyMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              Remover {selectedIds.size}
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs" onClick={() => setShowImport((v) => !v)}>
            <Upload className="h-3.5 w-3.5" />
            Importar em Massa
          </Button>
          <Button size="sm" className="gap-1.5 h-8 text-xs" onClick={handleAdd} disabled={isAdding}>
            <Plus className="h-3.5 w-3.5" />
            Adicionar
          </Button>
        </div>
      </div>

      {/* Import Panel */}
      {showImport && (
        <div className="rounded-lg border border-dashed border-primary/50 bg-primary/5 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <Upload className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary">Importação em Massa</p>
              <p className="text-xs text-muted-foreground mt-0.5">Uma variante por linha. Formatos aceitos:</p>
              <ul className="text-xs text-muted-foreground mt-1 space-y-0.5 list-disc list-inside">
                <li><code className="bg-muted px-1 rounded">Nome | Preço | PreçoOriginal | SKU</code></li>
                <li><code className="bg-muted px-1 rounded">Nome - Preço - PreçoOriginal</code></li>
                <li><code className="bg-muted px-1 rounded">Nome : Preço</code> ou <code className="bg-muted px-1 rounded">Nome ; Preço</code></li>
              </ul>
            </div>
          </div>
          <Textarea
            value={importText}
            onChange={(e) => handleImportTextChange(e.target.value)}
            placeholder={"100 Diamantes | 1500 | 2000\n200 Diamantes | 2800\n500 Diamantes | 6500 | 8000 | FF-500"}
            rows={6}
            className="text-sm font-mono resize-none"
          />
          {importPreview.length > 0 && (
            <div className="rounded-md border bg-card p-3">
              <p className="text-xs font-semibold mb-2 text-muted-foreground">
                Pré-visualização — {importPreview.length} variante(s) detectada(s):
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {importPreview.map((v, i) => (
                  <div key={i} className="flex items-center justify-between text-xs bg-muted/50 rounded px-2 py-1">
                    <span className="font-medium truncate max-w-[60%]">{v.name}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {v.originalPrice && (
                        <span className="text-muted-foreground line-through text-[10px]">{formatPrice(v.originalPrice)}</span>
                      )}
                      <span className="text-primary font-semibold">{formatPrice(v.price)}</span>
                      {v.sku && <Badge variant="outline" className="text-[10px] h-4">{v.sku}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {importText.trim() && importPreview.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-destructive">
              <AlertTriangle className="h-3.5 w-3.5" />
              Nenhuma variante válida detectada. Verifique o formato.
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={handleImportConfirm} disabled={importPreview.length === 0 || isImporting} className="gap-1.5">
              {isImporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              Importar {importPreview.length > 0 ? `(${importPreview.length})` : ""}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setShowImport(false); setImportText(""); setImportPreview([]); }} className="gap-1.5">
              <X className="h-3.5 w-3.5" />
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Search & Sort bar */}
      {variants.length > 3 && (
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar variantes..."
              className="pl-8 h-8 text-sm"
            />
            {searchQuery && (
              <button className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setSearchQuery("")}>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant={sortField === "name" ? "secondary" : "ghost"} className="h-8 text-xs px-2" onClick={() => toggleSort("name")}>
              Nome <SortIcon field="name" />
            </Button>
            <Button size="sm" variant={sortField === "price" ? "secondary" : "ghost"} className="h-8 text-xs px-2" onClick={() => toggleSort("price")}>
              Preço <SortIcon field="price" />
            </Button>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          Carregando opções...
        </div>
      )}

      {/* Empty state */}
      {!isLoading && variants.length === 0 && !isAdding && !showImport && (
        <div className="text-center py-6 text-sm text-muted-foreground border border-dashed rounded-lg">
          <p>Nenhuma opção cadastrada.</p>
          <p className="text-xs mt-1">Adicione variantes (ex: 100 Diamantes) ou use a importação em massa.</p>
        </div>
      )}

      {/* Variants list */}
      {displayVariants.length > 0 && (
        <div className="space-y-1">
          {displayVariants.length > 1 && (
            <div className="flex items-center gap-2 px-2 py-1 text-xs text-muted-foreground">
              <Checkbox
                checked={selectedIds.size === displayVariants.length && displayVariants.length > 0}
                onCheckedChange={toggleSelectAll}
                className="h-3.5 w-3.5"
              />
              <span>Selecionar todos ({displayVariants.length})</span>
            </div>
          )}

          {displayVariants.map((variant) => (
            <div
              key={variant.id}
              className={`rounded-lg border p-3 transition-colors ${
                editingId === variant.id
                  ? "border-primary bg-primary/5"
                  : selectedIds.has(variant.id)
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-card hover:border-border/80"
              }`}
            >
              {editingId === variant.id ? (
                <div>
                  <p className="text-xs font-semibold text-primary mb-3">Editar Opção</p>
                  <VariantForm formData={formData} setFormData={setFormData} onSubmit={handleSubmit} onCancel={handleCancel} isSubmitting={isSubmitting} isEditing />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Checkbox checked={selectedIds.has(variant.id)} onCheckedChange={() => toggleSelect(variant.id)} className="h-3.5 w-3.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium truncate">{variant.name}</span>
                      {variant.sku && <Badge variant="outline" className="text-[10px] h-4 px-1 flex-shrink-0">{variant.sku}</Badge>}
                      {variant.isActive === 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1 flex-shrink-0 opacity-60">Inativo</Badge>}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      {variant.originalPrice && variant.originalPrice > variant.price && (
                        <span className="text-[10px] text-muted-foreground line-through">{formatPrice(variant.originalPrice)}</span>
                      )}
                      <span className="text-sm font-semibold text-primary">{formatPrice(variant.price)}</span>
                      {variant.description && <span className="text-xs text-muted-foreground truncate max-w-[120px]">{variant.description}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Switch checked={variant.isActive === 1} onCheckedChange={() => handleToggleActive(variant)} className="scale-75" />
                    <Button size="icon" variant="ghost" className="h-7 w-7" title="Duplicar" onClick={() => handleDuplicate(variant)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" title="Editar" onClick={() => handleEdit(variant)}>
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" title="Remover" onClick={() => handleDelete(variant.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {searchQuery && displayVariants.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhuma variante encontrada para "{searchQuery}".
            </p>
          )}
        </div>
      )}

      {/* Add new variant form */}
      {isAdding && (
        <div className="rounded-lg border border-primary bg-primary/5 p-4">
          <p className="text-sm font-semibold mb-3 text-primary">Nova Opção</p>
          <VariantForm formData={formData} setFormData={setFormData} onSubmit={handleSubmit} onCancel={handleCancel} isSubmitting={isSubmitting} isEditing={false} />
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
          <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Ex: 100 Diamantes" className="h-8 text-sm mt-1" />
        </div>
        <div>
          <Label className="text-xs">SKU (opcional)</Label>
          <Input value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} placeholder="Ex: FF-100" className="h-8 text-sm mt-1" />
        </div>
        <div>
          <Label className="text-xs">Preço (Kz) *</Label>
          <Input type="number" min="0" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} placeholder="Ex: 1500.00" className="h-8 text-sm mt-1" />
        </div>
        <div>
          <Label className="text-xs">Preço Original (Kz)</Label>
          <Input type="number" min="0" step="0.01" value={formData.originalPrice} onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })} placeholder="Ex: 2000.00" className="h-8 text-sm mt-1" />
        </div>
      </div>
      <div>
        <Label className="text-xs">Descrição (opcional)</Label>
        <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Descrição específica desta opção..." rows={2} className="text-sm mt-1 resize-none" />
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch checked={formData.isActive} onCheckedChange={(v) => setFormData({ ...formData, isActive: v })} />
          <Label className="text-xs">Ativo</Label>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">Ordem:</Label>
          <Input type="number" min="0" value={formData.sortOrder} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className="h-7 w-16 text-xs" />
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
