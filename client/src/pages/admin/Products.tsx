import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/const";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Eye, EyeOff, Loader2, FileJson, FileSpreadsheet, FileText } from "lucide-react";
import ProductForm from "@/components/admin/ProductForm";
import {
  buildChatGptProductRecords,
  getProductFeedText,
  type ProductFeedFormat,
  type ProductFeedProduct,
} from "@/lib/productExport";

const MAX_FEED_SIZE_BYTES = 20 * 1024 * 1024;

function formatMiB(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2) + " MiB";
}

export default function AdminProducts() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  const { data: products, isLoading, refetch } = trpc.admin.products.list.useQuery();
  const { data: categories } = trpc.admin.categories.list.useQuery();
  const {
    refetch: fetchActiveProductsForExport,
    isFetching: isExporting,
  } = trpc.admin.products.exportActive.useQuery(undefined, {
    enabled: false,
    retry: false,
  });
  const deleteMutation = trpc.admin.products.delete.useMutation();
  const updateMutation = trpc.admin.products.update.useMutation();

  const handleExport = async (format: ProductFeedFormat) => {
    try {
      if (typeof CompressionStream === "undefined") {
        throw new Error("Este navegador não suporta compressão Gzip. Actualiza o navegador e tenta novamente.");
      }

      const result = await fetchActiveProductsForExport();
      if (result.error) throw result.error;

      const activeProducts = (result.data ?? []) as unknown as ProductFeedProduct[];
      const feed = buildChatGptProductRecords(activeProducts, window.location.origin);

      if (feed.errors.length > 0) {
        const visibleErrors = feed.errors.slice(0, 4).join(" | ");
        const remaining = feed.errors.length > 4 ? " (+" + (feed.errors.length - 4) + " outros)" : "";
        toast.error(
          "Feed não gerado. Corrige os dados obrigatórios: " + visibleErrors + remaining,
          { duration: 10000 },
        );
        return;
      }

      if (feed.records.length === 0) {
        toast.info("Não existem produtos activos e prontos para exportar.");
        return;
      }

      const content = getProductFeedText(feed.records, format);
      const uncompressedSize = new TextEncoder().encode(content).byteLength;
      if (uncompressedSize > MAX_FEED_SIZE_BYTES) {
        toast.error(
          "O feed descompactado tem " + formatMiB(uncompressedSize) + ". O limite é 20 MiB. Usa Hosted URL ou SFTP para catálogos maiores.",
          { duration: 10000 },
        );
        return;
      }

      const sourceBlob = new Blob([content], { type: "application/octet-stream" });
      const compressedStream = sourceBlob.stream().pipeThrough(new CompressionStream("gzip"));
      const compressedBlob = await new Response(compressedStream).blob();

      if (compressedBlob.size > MAX_FEED_SIZE_BYTES) {
        toast.error(
          "O ficheiro Gzip tem " + formatMiB(compressedBlob.size) + ". O limite é 20 MiB. Usa Hosted URL ou SFTP para catálogos maiores.",
          { duration: 10000 },
        );
        return;
      }

      const downloadUrl = window.URL.createObjectURL(compressedBlob);
      const link = document.createElement("a");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);

      link.href = downloadUrl;
      link.download = "md-recargas-chatgpt-products-" + timestamp + "." + format;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1500);

      toast.success(
        "Feed gerado: " + feed.records.length + " registo(s) em " + format.toUpperCase() + " · " + formatMiB(compressedBlob.size) + " comprimido.",
      );
    } catch (error) {
      console.error("Erro ao gerar feed de produtos ChatGPT:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o feed. Verifica a ligação e tenta novamente.",
      );
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja deletar este produto?")) return;

    setIsDeleting(id);
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Produto deletado com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao deletar produto");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleToggleActive = async (product: any) => {
    try {
      await updateMutation.mutateAsync({
        id: product.id,
        data: {
          isActive: product.isActive === 1 ? 0 : 1,
        },
      });
      toast.success("Produto " + (product.isActive === 1 ? "desativado" : "ativado") + " com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar produto");
    }
  };

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setEditingProduct(null);
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold mb-1">Gerenciar Produtos</h1>
          <p className="text-sm text-muted-foreground">
            Adicione, edite ou remova produtos do seu catálogo
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => handleExport("jsonl.gz")}
            disabled={isExporting || isLoading}
            className="gap-2"
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileJson className="h-4 w-4" />}
            Feed JSONL.GZ
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExport("csv.gz")}
            disabled={isExporting || isLoading}
            className="gap-2"
          >
            <FileSpreadsheet className="h-4 w-4" />
            CSV.GZ
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExport("tsv.gz")}
            disabled={isExporting || isLoading}
            className="gap-2"
          >
            <FileText className="h-4 w-4" />
            TSV.GZ
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => setEditingProduct(null)}
                className="gap-2 self-start sm:self-auto"
                size="sm"
              >
                <Plus className="h-4 w-4" />
                Novo Produto
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? "Editar Produto" : "Novo Produto"}
                </DialogTitle>
              </DialogHeader>
              <ProductForm
                product={editingProduct}
                categories={categories || []}
                onSuccess={handleFormSuccess}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Produtos ({products?.length || 0})</CardTitle>
          <p className="text-sm text-muted-foreground">
            O feed inclui apenas produtos activos e variantes activas. Cada registo contém os campos obrigatórios do esquema de descoberta de produtos da OpenAI.
          </p>
          <p className="text-xs text-muted-foreground">
            A marca é preenchida com o nome da categoria do produto. Confirma que as categorias correspondem às marcas reais; a disponibilidade é enviada como unknown porque o catálogo não mantém stock por produto.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">
            <strong>Atenção ao mercado:</strong> a documentação estável da OpenAI indica actualmente suporte padrão para US, CA e MX, com uploads padrão direccionados para US. O feed desta loja é configurado para Angola (AO/AOA); confirma no Merchant Portal se Angola já está habilitada para a tua conta antes de enviar.
          </div>
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : products && products.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold">Produto</th>
                    <th className="text-left py-3 px-4 font-semibold">Categoria</th>
                    <th className="text-left py-3 px-4 font-semibold">Tipo</th>
                    <th className="text-left py-3 px-4 font-semibold">Preço</th>
                    <th className="text-left py-3 px-4 font-semibold">Status</th>
                    <th className="text-left py-3 px-4 font-semibold">Destaque</th>
                    <th className="text-left py-3 px-4 font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const category = categories?.find(c => c.id === product.categoryId);
                    return (
                      <tr key={product.id} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {product.imageUrl && (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="h-10 w-10 rounded object-cover"
                              />
                            )}
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-xs text-muted-foreground">{product.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline">{category?.name || "N/A"}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={product.categoryType === "physical" ? "default" : "secondary"}>
                            {product.categoryType === "physical" ? "Físico" : "Digital"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium">{formatPrice(product.price)}</p>
                            {product.originalPrice && (
                              <p className="text-xs text-muted-foreground line-through">
                                {formatPrice(product.originalPrice)}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={product.isActive === 1 ? "default" : "secondary"}
                          >
                            {product.isActive === 1 ? "Ativo" : "Inativo"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={product.isFeatured === 1 ? "default" : "outline"}
                          >
                            {product.isFeatured === 1 ? "Sim" : "Não"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleToggleActive(product)}
                              title={product.isActive === 1 ? "Desativar" : "Ativar"}
                            >
                              {product.isActive === 1 ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => setEditingProduct(product)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Editar Produto</DialogTitle>
                                </DialogHeader>
                                <ProductForm
                                  product={product}
                                  categories={categories || []}
                                  onSuccess={handleFormSuccess}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleDelete(product.id)}
                              disabled={isDeleting === product.id}
                            >
                              {isDeleting === product.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhum produto encontrado
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
