import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import AdminLayout from "@/pages/admin/AdminLayout";

import {
  Loader2,
  Eye,
  EyeOff,
  Save,
  Plus,
  Trash2,
} from "lucide-react";

export default function AdminSocialLinks() {
  const utils = trpc.useUtils();

  const { data = [], isLoading } = trpc.socialLinks.getAll.useQuery();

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

  const remove = trpc.socialLinks.delete.useMutation({
    onSuccess: () => {
      utils.socialLinks.getAll.invalidate();
      toast.success("Removido!");
    },
  });

  const [form, setForm] = useState({
    platform: "",
    url: "",
  });

  const [editingId, setEditingId] = useState<number | null>(null);

  /* ===================== SAVE ===================== */
  const handleSave = async () => {
    if (!form.platform || !form.url) {
      toast.error("Preenche todos os campos");
      return;
    }

    try {
      if (editingId) {
        await update.mutateAsync({
          id: editingId,
          platform: form.platform.toLowerCase(),
          url: form.url,
        });
      } else {
        // Verificar se já existe uma plataforma com esse nome antes de criar
        const exists = data.find(
          (i: any) => i.platform.toLowerCase() === form.platform.toLowerCase()
        );

        if (exists) {
          toast.error("Esta plataforma já está cadastrada. Edite-a na lista abaixo.");
          return;
        }

        await create.mutateAsync({
          platform: form.platform.toLowerCase(),
          url: form.url,
          order: data.length,
        });
      }

      setForm({ platform: "", url: "" });
      setEditingId(null);
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar rede social");
    }
  };

  /* ===================== EDIT ===================== */
  const handleEdit = (item: any) => {
    setForm({
      platform: item.platform,
      url: item.url,
    });
    setEditingId(item.id);
    // Scroll para o topo para facilitar a edição
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AdminLayout>

      <div className="space-y-6">

        {/* HEADER */}
        <div>
          <h1 className="text-3xl font-bold">Redes Sociais</h1>
          <p className="text-gray-400">
            Gerencia os links que aparecem no footer do site
          </p>
        </div>

        {/* FORM */}
        <Card className="p-5 space-y-3">

          <Input
            placeholder="plataforma (facebook, instagram, tiktok...)"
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

          <div className="flex gap-2">
            <Button onClick={handleSave} className="gap-2">
              <Save className="h-4 w-4" />
              Guardar
            </Button>

            {editingId && (
              <Button
                variant="outline"
                onClick={() => {
                  setForm({ platform: "", url: "" });
                  setEditingId(null);
                }}
              >
                Cancelar
              </Button>
            )}
          </div>

        </Card>

        {/* LISTA */}
        <Card className="p-5">

          <h2 className="font-bold mb-4">Redes Cadastradas</h2>

          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : data.length === 0 ? (
            <p className="text-gray-400">
              Nenhuma rede social cadastrada
            </p>
          ) : (
            <div className="space-y-2">

              {data
                .sort((a: any, b: any) => a.order - b.order)
                .map((item: any) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center border p-3 rounded"
                  >

                    <div>
                      <p className="font-semibold capitalize">
                        {item.platform}
                      </p>
                      <p className="text-xs text-gray-400">
                        {item.url}
                      </p>
                    </div>

                    <div className="flex gap-2">

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(item)}
                      >
                        Editar
                      </Button>

                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => remove.mutate(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                    </div>

                  </div>
                ))}

            </div>
          )}

        </Card>

      </div>

    </AdminLayout>
  );
}
