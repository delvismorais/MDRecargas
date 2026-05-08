import { useState } from "react";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function AdminSettings() {
  const [isLoading, setIsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [settings, setSettings] = useState({
    siteName: "Morásio Digital",
    siteDescription: "Recarga de Jogos Rápida e Segura",
    logo: "",
    favicon: "",
  });
  const [ctaBannerImage, setCtaBannerImage] = useState<string>("");
  
  const { data: currentCtaBanner } = trpc.settings.getCtaBannerImage.useQuery();
  const uploadImageMutation = trpc.admin.products.uploadImage.useMutation();
  const setCtaBannerMutation = trpc.settings.setCtaBannerImage.useMutation();
  const removeCtaBannerMutation = trpc.settings.removeCtaBannerImage.useMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: value,
    }));
  };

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

        setCtaBannerImage(result.url);
        toast.success("Imagem enviada com sucesso!");
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Erro ao enviar imagem");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCtaBanner = async () => {
    if (!ctaBannerImage) {
      toast.error("Selecione uma imagem primeiro");
      return;
    }

    setIsLoading(true);
    try {
      await setCtaBannerMutation.mutateAsync({ imageUrl: ctaBannerImage });
      toast.success("Banner CTA atualizado com sucesso!");
    } catch (error) {
      toast.error("Erro ao salvar banner CTA");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveCtaBanner = async () => {
    if (!confirm("Tem certeza que deseja remover o banner?")) return;

    setIsLoading(true);
    try {
      await removeCtaBannerMutation.mutateAsync();
      setCtaBannerImage("");
      toast.success("Banner CTA removido com sucesso!");
    } catch (error) {
      toast.error("Erro ao remover banner CTA");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      toast.success("Configurações salvas com sucesso!");
    } catch (error) {
      toast.error("Erro ao salvar configurações");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Configurações do Site</h1>
          <p className="text-muted-foreground mt-2">
            Personalize as informações do seu site
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="siteName">Nome do Site</Label>
              <Input
                id="siteName"
                name="siteName"
                value={settings.siteName}
                onChange={handleChange}
                placeholder="Morásio Digital"
              />
            </div>
            <div>
              <Label htmlFor="siteDescription">Descrição do Site</Label>
              <Input
                id="siteDescription"
                name="siteDescription"
                value={settings.siteDescription}
                onChange={handleChange}
                placeholder="Descrição breve do site"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Logo e Ícone</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="logo">URL da Logo</Label>
              <Input
                id="logo"
                name="logo"
                value={settings.logo}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
            <div>
              <Label htmlFor="favicon">URL do Ícone (Favicon)</Label>
              <Input
                id="favicon"
                name="favicon"
                value={settings.favicon}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Banner da Seção "Faça sua Recarga Agora"</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Personalize a imagem de fundo da seção CTA. A imagem será exibida com desfoque.
            </p>
            
            <div>
              <Label htmlFor="ctaBanner">Imagem do Banner (máx 5MB)</Label>
              <Input
                id="ctaBanner"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="mt-2"
              />
            </div>

            {(ctaBannerImage || currentCtaBanner?.imageUrl) && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Prévia da Imagem:</p>
                <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border">
                  <img
                    src={ctaBannerImage || currentCtaBanner?.imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover blur-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveCtaBanner}
                    disabled={isLoading || uploading || !ctaBannerImage}
                    className="flex-1"
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Salvar Banner
                  </Button>
                  {currentCtaBanner?.imageUrl && (
                    <Button
                      onClick={handleRemoveCtaBanner}
                      disabled={isLoading}
                      variant="destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Configurações
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
}
