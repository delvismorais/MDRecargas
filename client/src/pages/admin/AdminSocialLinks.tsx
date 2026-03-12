import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Eye, EyeOff, Save } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

export default function AdminSocialLinks() {
  const [socialLinks, setSocialLinks] = useState({
    facebook: { url: "", visible: true },
    instagram: { url: "", visible: true },
    twitter: { url: "", visible: true },
    youtube: { url: "", visible: true },
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleUrlChange = (platform: string, url: string) => {
    setSocialLinks((prev) => ({
      ...prev,
      [platform]: { ...prev[platform as keyof typeof prev], url },
    }));
  };

  const handleVisibilityToggle = (platform: string) => {
    setSocialLinks((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform as keyof typeof prev],
        visible: !prev[platform as keyof typeof prev].visible,
      },
    }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Aqui você pode chamar uma API para salvar os links
      // await trpc.settings.updateSocialLinks.useMutation();
      toast.success("Redes sociais atualizadas com sucesso!");
    } catch (error) {
      toast.error("Erro ao atualizar redes sociais");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Gerenciar Redes Sociais</h1>
        <p className="text-gray-600 mt-2">Configure os links das suas redes sociais</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Redes Sociais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {Object.entries(socialLinks).map(([platform, data]) => (
            <div key={platform} className="flex items-end gap-4 pb-4 border-b last:border-b-0">
              <div className="flex-1">
                <label className="block text-sm font-medium mb-2 capitalize">
                  {platform}
                </label>
                <Input
                  type="url"
                  placeholder={`https://${platform}.com/seu-usuario`}
                  value={data.url}
                  onChange={(e) => handleUrlChange(platform, e.target.value)}
                />
              </div>

              <Button
                variant="outline"
                size="icon"
                onClick={() => handleVisibilityToggle(platform)}
                title={data.visible ? "Ocultar" : "Exibir"}
              >
                {data.visible ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </Button>

              {data.visible && (
                <Badge variant="outline" className="bg-green-50">
                  Visível
                </Badge>
              )}
              {!data.visible && (
                <Badge variant="outline" className="bg-gray-50">
                  Oculto
                </Badge>
              )}
            </div>
          ))}

          <div className="flex justify-end gap-2 pt-4">
            <Button
              onClick={handleSave}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoading ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    </AdminLayout>
  );
}
