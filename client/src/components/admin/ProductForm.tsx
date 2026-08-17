import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import ProductVariantsManager from "@/components/admin/ProductVariantsManager";

interface ProductFormProps {
  product?: any;
  categories: any[];
  onSuccess: () => void;
}

export default function ProductForm({ product, categories, onSuccess }: ProductFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(product?.imageUrl || null);
  const [additionalImagePreviews, setAdditionalImagePreviews] = useState<string[]>(
    product?.additionalImages || []
  );
  const [formData, setFormData] = useState({
    categoryId: product?.categoryId || "",
    name: product?.name || "",
    slug: product?.slug || "",
    shortDescription: product?.shortDescription || "",
    description: product?.description || "",
    imageUrl: product?.imageUrl || "",
    price: product?.price ? (product.price / 100).toString() : "",
    originalPrice: product?.originalPrice ? (product.originalPrice / 100).toString() : "",
    bonus: product?.bonus || "",
    isActive: product?.isActive === 1,
    isFeatured: product?.isFeatured === 1,
    isDynamic: product?.isDynamic === 1,
    categoryType: product?.categoryType || "digital",
    productSubtype: product?.productSubtype || "digital_game",
    requiresPlayerId: product?.requiresPlayerId === 1,
    subCategory: product?.subCategory || "",
    shippingCost: product?.shippingCost ? (product.shippingCost / 100).toString() : "0",
    additionalImages: product?.additionalImages || [],
    videoUrl: product?.videoUrl || "",
  });

  const createMutation = trpc.admin.products.create.useMutation();
  const updateMutation = trpc.admin.products.update.useMutation();
  const uploadMutation = trpc.admin.products.uploadImage.useMutation();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Máximo 5MB.");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Por favor, selecione uma imagem válida.");
      return;
    }

    setIsUploading(true);
    try {
      // Read file as base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        const base64Data = base64.split(",")[1];

        try {
          const result = await uploadMutation.mutateAsync({
            fileData: base64Data,
            fileName: file.name,
            mimeType: file.type,
          });

          setFormData({ ...formData, imageUrl: result.url });
          setImagePreview(result.url);
          toast.success("Imagem enviada com sucesso!");
        } catch (error) {
          toast.error("Erro ao fazer upload da imagem");
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Erro ao processar imagem");
      setIsUploading(false);
    }
  };

  const handleAdditionalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check if adding these files would exceed the limit of 5
    if (additionalImagePreviews.length + files.length > 5) {
      toast.error("Máximo de 5 imagens adicionais permitidas.");
      return;
    }

    setIsUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`Arquivo ${file.name} muito grande. Máximo 5MB.`);
          continue;
        }

        // Validate file type
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} não é uma imagem válida.`);
          continue;
        }

        // Read file as base64
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => resolve(event.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const base64Data = base64.split(",")[1];

        try {
          const result = await uploadMutation.mutateAsync({
            fileData: base64Data,
            fileName: file.name,
            mimeType: file.type,
          });

          uploadedUrls.push(result.url);
        } catch (error) {
          toast.error(`Erro ao fazer upload de ${file.name}`);
        }
      }

      if (uploadedUrls.length > 0) {
        const newAdditionalImages = [...formData.additionalImages, ...uploadedUrls];
        setFormData({ ...formData, additionalImages: newAdditionalImages });
        setAdditionalImagePreviews(newAdditionalImages);
        toast.success(`${uploadedUrls.length} imagem(ns) enviada(s) com sucesso!`);
      }
    } catch (error) {
      toast.error("Erro ao processar imagens");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setFormData({ ...formData, imageUrl: "" });
    setImagePreview(null);
  };

  const handleRemoveAdditionalImage = (index: number) => {
    const newAdditionalImages = formData.additionalImages.filter((_, i) => i !== index);
    setFormData({ ...formData, additionalImages: newAdditionalImages });
    setAdditionalImagePreviews(newAdditionalImages);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const data = {
        categoryId: Number(formData.categoryId),
        name: formData.name,
        slug: formData.slug,
        shortDescription: formData.shortDescription || undefined,
        description: formData.description || undefined,
        imageUrl: formData.imageUrl || undefined,
        // For dynamic products, price can be 0 (will be derived from variants)
        price: formData.isDynamic && !formData.price ? 0 : Math.round(Number(formData.price) * 100),
        originalPrice: formData.originalPrice ? Math.round(Number(formData.originalPrice) * 100) : undefined,
        bonus: formData.bonus || undefined,
        isActive: formData.isActive ? 1 : 0,
        isFeatured: formData.isFeatured ? 1 : 0,
        isDynamic: formData.isDynamic ? 1 : 0,
        categoryType: formData.categoryType as "digital" | "physical",
        productSubtype: formData.productSubtype as "physical" | "digital_game" | "digital_other",
        requiresPlayerId: formData.requiresPlayerId ? 1 : 0,
        subCategory: formData.subCategory || undefined,
        shippingCost: formData.categoryType === "physical" ? Math.round(Number(formData.shippingCost) * 100) : 0,
        additionalImages: formData.additionalImages.length > 0 ? formData.additionalImages : undefined,
        videoUrl: formData.videoUrl || undefined,
      };

      if (product) {
        await updateMutation.mutateAsync({
          id: product.id,
          data,
        });
        toast.success("Produto atualizado com sucesso!");
      } else {
        await createMutation.mutateAsync(data);
        toast.success("Produto criado com sucesso!");
      }

      onSuccess();
    } catch (error) {
      toast.error(product ? "Erro ao atualizar produto" : "Erro ao criar produto");
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData({
      ...formData,
      name,
      slug: !product ? generateSlug(name) : formData.slug,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Categoria */}
      <div>
        <Label htmlFor="categoryId">Categoria *</Label>
        <Select
          value={formData.categoryId.toString()}
          onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione uma categoria" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id.toString()}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tipo de Produto */}
      <div>
        <Label htmlFor="categoryType">Tipo de Produto *</Label>
        <Select
          value={formData.categoryType}
          onValueChange={(value) => {
            setFormData({ 
              ...formData, 
              categoryType: value,
              productSubtype: value === "physical" ? "physical" : "digital_game"
            });
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione o tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="digital">Digital</SelectItem>
            <SelectItem value="physical">Físico</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Subtipo de Produto (apenas para digitais) */}
      {formData.categoryType === "digital" && (
        <div>
          <Label htmlFor="productSubtype">Subtipo de Produto *</Label>
          <Select
            value={formData.productSubtype}
            onValueChange={(value) => setFormData({ ...formData, productSubtype: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o subtipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="digital_game">Digital - Jogo</SelectItem>
              <SelectItem value="digital_other">Digital - Outros (PDF, eBook, Curso, etc.)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {formData.categoryType === "digital" && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="requiresPlayerId"
              checked={formData.requiresPlayerId}
              onCheckedChange={(checked) => setFormData({ ...formData, requiresPlayerId: checked === true })}
            />
            <div>
              <Label htmlFor="requiresPlayerId" className="cursor-pointer font-semibold">Exigir ID do jogador no checkout</Label>
              <p className="mt-1 text-xs text-muted-foreground">Use apenas quando a entrega depender de um ID. O nickname continua opcional; Free Fire exige verificação automática no checkout.</p>
            </div>
          </div>
        </div>
      )}

      {/* Subcategoria */}
      <div>
        <Label htmlFor="subCategory">Subcategoria</Label>
        <Input
          id="subCategory"
          value={formData.subCategory}
          onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
          placeholder="Ex: Eletrônicos, Acessórios, etc."
        />
      </div>

      {/* Nome */}
      <div>
        <Label htmlFor="name">Nome do Produto *</Label>
        <Input
          id="name"
          required
          value={formData.name}
          onChange={handleNameChange}
          placeholder="Ex: 100 Diamantes"
        />
      </div>

      {/* Slug */}
      <div>
        <Label htmlFor="slug">Slug *</Label>
        <Input
          id="slug"
          required
          value={formData.slug}
          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
          placeholder="Ex: 100-diamantes"
        />
      </div>

      {/* Descrição Curta */}
      <div>
        <Label htmlFor="shortDescription">Descrição Curta</Label>
        <Input
          id="shortDescription"
          value={formData.shortDescription}
          onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
          placeholder="Ex: 100 Diamantes + Bônus"
        />
      </div>

      {/* Descrição Completa */}
      <div>
        <Label htmlFor="description">Descrição Completa</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Descrição detalhada do produto..."
          rows={4}
        />
      </div>

      {/* Upload de Imagem Principal */}
      <div className="space-y-3">
        <Label>Imagem Principal do Produto</Label>
        
        {/* Image Preview */}
        {imagePreview && (
          <div className="relative w-full h-48 rounded-lg border border-border overflow-hidden bg-muted">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Upload Input */}
        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer">
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={isUploading}
            className="hidden"
            id="imageInput"
          />
          <label htmlFor="imageInput" className="cursor-pointer block">
            {isUploading ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Enviando...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <span className="font-medium">Clique para selecionar uma imagem</span>
                <span className="text-xs text-muted-foreground">PNG, JPG, GIF até 5MB</span>
              </div>
            )}
          </label>
        </div>
      </div>

      {/* Upload de Imagens Adicionais */}
      <div className="space-y-3">
        <Label>Imagens Adicionais (até 5)</Label>
        
        {/* Additional Images Preview */}
        {additionalImagePreviews.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            {additionalImagePreviews.map((url, index) => (
              <div key={index} className="relative w-full h-32 rounded-lg border border-border overflow-hidden bg-muted">
                <img
                  src={url}
                  alt={`Imagem adicional ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveAdditionalImage(index)}
                  className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload Input for Additional Images */}
        {additionalImagePreviews.length < 5 && (
          <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleAdditionalImageUpload}
              disabled={isUploading}
              className="hidden"
              id="additionalImagesInput"
            />
            <label htmlFor="additionalImagesInput" className="cursor-pointer block">
              {isUploading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Enviando...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm font-medium">Adicionar mais imagens</span>
                  <span className="text-xs text-muted-foreground">
                    {additionalImagePreviews.length}/5 imagens
                  </span>
                </div>
              )}
            </label>
          </div>
        )}
      </div>

      {/* URL do Vídeo */}
      <div>
        <Label htmlFor="videoUrl">URL do Vídeo (YouTube, Vimeo, etc.)</Label>
        <Input
          id="videoUrl"
          value={formData.videoUrl}
          onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
          placeholder="https://www.youtube.com/watch?v=..."
        />
      </div>

      {/* Tipo de Produto: Simples vs Dinâmico — Etapa 2 */}
      <div className="rounded-lg border border-border p-4 space-y-3 bg-muted/30">
        <div className="flex items-start gap-3">
          <Checkbox
            id="isDynamic"
            checked={formData.isDynamic}
            onCheckedChange={(checked) =>
              setFormData({ ...formData, isDynamic: checked as boolean })
            }
          />
          <div>
            <Label htmlFor="isDynamic" className="font-semibold cursor-pointer">
              Produto Dinâmico (com Variantes)
            </Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ative se este produto tem múltiplas opções de preço (ex: 100, 200, 500 Diamantes).
              O preço será definido pelas variantes abaixo. O campo "Preço" torna-se opcional.
            </p>
          </div>
        </div>
      </div>

      {/* Preço */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="price">
            Preço (Kz){formData.isDynamic ? " (opcional para produtos dinâmicos)" : " *"}
          </Label>
          <Input
            id="price"
            type="number"
            required={!formData.isDynamic}
            step="0.01"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            placeholder={formData.isDynamic ? "Deixe em branco (preço vem das variantes)" : "0.00"}
          />
          {formData.isDynamic && (
            <p className="text-xs text-muted-foreground mt-1">
              Para produtos dinâmicos, o preço exibido será o menor preço das variantes.
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="originalPrice">Preço Original (Kz)</Label>
          <Input
            id="originalPrice"
            type="number"
            step="0.01"
            value={formData.originalPrice}
            onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
            placeholder="0.00"
          />
        </div>
      </div>

      {/* Custo de Frete (apenas para produtos físicos) */}
      {formData.categoryType === "physical" && (
        <div>
          <Label htmlFor="shippingCost">Custo de Frete (Kz)</Label>
          <Input
            id="shippingCost"
            type="number"
            step="0.01"
            value={formData.shippingCost}
            onChange={(e) => setFormData({ ...formData, shippingCost: e.target.value })}
            placeholder="0.00 (0 para frete grátis)"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Digite 0 para frete grátis
          </p>
        </div>
      )}

      {/* Bônus */}
      <div>
        <Label htmlFor="bonus">Bônus</Label>
        <Input
          id="bonus"
          value={formData.bonus}
          onChange={(e) => setFormData({ ...formData, bonus: e.target.value })}
          placeholder="Ex: +10 Diamantes Bônus"
        />
      </div>

      {/* Checkboxes */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="isActive"
            checked={formData.isActive}
            onCheckedChange={(checked) =>
              setFormData({ ...formData, isActive: checked as boolean })
            }
          />
          <Label htmlFor="isActive" className="font-normal cursor-pointer">
            Produto Ativo
          </Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox
            id="isFeatured"
            checked={formData.isFeatured}
            onCheckedChange={(checked) =>
              setFormData({ ...formData, isFeatured: checked as boolean })
            }
          />
          <Label htmlFor="isFeatured" className="font-normal cursor-pointer">
            Produto em Destaque
          </Label>
        </div>
      </div>

      {/* Botões */}
      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={isSubmitting || isUploading}
          className="flex-1"
        >
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {product ? "Atualizar Produto" : "Criar Produto"}
        </Button>
      </div>

      {/* Variants Manager — only shown when editing an existing product */}
      {product?.id && (
        <>
          <Separator className="my-2" />
          <ProductVariantsManager productId={product.id} />
        </>
      )}

      {!product && (
        <p className="text-xs text-muted-foreground text-center pb-2">
          Salve o produto primeiro para adicionar opções/variantes.
        </p>
      )}
    </form>
  );
}
