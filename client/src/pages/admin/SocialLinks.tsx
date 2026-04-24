import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

export default function SocialLinks() {
  const utils = trpc.useUtils();

  const socialLinksQuery = trpc.socialLinks.getAll.useQuery();

  const create = trpc.socialLinks.create.useMutation({
    onSuccess: () => {
      utils.socialLinks.getAll.invalidate();
      toast.success("Criado com sucesso!");
    },
  });

  const update = trpc.socialLinks.update.useMutation({
    onSuccess: () => {
      utils.socialLinks.getAll.invalidate();
      toast.success("Atualizado!");
    },
  });

  const [form, setForm] = useState({
    platform: "",
    url: "",
  });

  const handleSave = async () => {
    if (!form.platform || !form.url) {
      toast.error("Preencha todos os campos");
      return;
    }

    const exists = socialLinksQuery.data?.find(
      (i: any) => i.platform === form.platform.toLowerCase()
    );

    if (exists) {
      await update.mutateAsync({
        id: exists.id,
        ...form,
        platform: form.platform.toLowerCase(),
      });
    } else {
      await create.mutateAsync({
        ...form,
        platform: form.platform.toLowerCase(),
      });
    }

    setForm({ platform: "", url: "" });
  };

  return (
    <div className="space-y-6">

      <h1 className="text-2xl font-bold">Redes Sociais</h1>

      <Card>
        <CardHeader>
          <CardTitle>Adicionar / Atualizar</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">

          <Input
            placeholder="Ex: facebook"
            value={form.platform}
            onChange={(e) =>
              setForm({ ...form, platform: e.target.value })
            }
          />

          <Input
            placeholder="https://..."
            value={form.url}
            onChange={(e) =>
              setForm({ ...form, url: e.target.value })
            }
          />

          <Button onClick={handleSave} className="gap-2">
            <Save className="h-4 w-4" />
            Guardar
          </Button>

        </CardContent>
      </Card>

      {/* LISTA */}
      <Card>
        <CardHeader>
          <CardTitle>Atuais</CardTitle>
        </CardHeader>

        <CardContent className="space-y-2">

          {socialLinksQuery.data?.map((item: any) => (
            <div
              key={item.id}
              className="flex justify-between border p-3 rounded"
            >
              <span>{item.platform}</span>
              <span className="text-sm text-gray-400">{item.url}</span>
            </div>
          ))}

        </CardContent>
      </Card>

    </div>
  );
}
