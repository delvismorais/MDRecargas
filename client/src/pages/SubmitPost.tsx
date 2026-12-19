import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Loader2, Upload } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import DragDropUpload from "@/components/DragDropUpload";

export default function SubmitPost() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [formData, setFormData] = useState({
    title: "",
    excerpt: "",
    content: "",
    gameNickname: "",
    gameId: "",
    authorName: "",
    authorEmail: "",
    authorNick: "",
    category: "dicas", // dicas, histórias, vídeos, batalhas, etc
    videoUrl: "",
  });

  const submitMutation = trpc.blog.submitPost.useMutation();
  const uploadImageMutation = trpc.upload.uploadImage.useMutation();
  useEffect(() => {
    if (user) {
      setFormData((current) => ({
        ...current,
        authorName: current.authorName || user.creatorName || user.name || "",
      }));
    }
  }, [user]);

  const handleImageSelect = (file: File, preview: string) => {
    setImageFile(file);
    setImagePreview(preview);
  };

  const uploadFile = async (file: File) => {
    return new Promise<{url: string, fileKey: string}>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        const base64Data = base64.split(",")[1];
        try {
          const result = await uploadImageMutation.mutateAsync({
            fileData: base64Data,
            fileName: file.name,
            mimeType: file.type,
          });
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.content) {
      toast.error("Título e conteúdo são obrigatórios.");
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl = "";
      let avatarUrl = "";
      if (!isAuthenticated && (!formData.authorName || !formData.authorEmail)) {
        toast.error("Visitantes devem informar nome e e-mail do criador.");
        return;
      }
      
      // Upload de imagem se fornecida
      if (imageFile) {
        try {
          const result = await uploadFile(imageFile);
          imageUrl = result.url;
        } catch (error) {
          console.error("Erro ao fazer upload da imagem:", error);
          throw new Error("Erro ao fazer upload da imagem");
        }
      }

      await submitMutation.mutateAsync({
        title: formData.title,
        excerpt: formData.excerpt,
        content: formData.content,
        imageUrl,
        authorAvatarUrl: avatarUrl || undefined,
        category: formData.category,
        gameNickname: formData.gameNickname,
        gameId: formData.gameId,
        authorName: isAuthenticated ? (formData.authorName || user?.creatorName || user?.name || "") : formData.authorName,
        authorEmail: isAuthenticated ? user?.email : formData.authorEmail,
        authorNick: formData.authorNick,
        videoUrl: formData.videoUrl || undefined,
      });

      toast.success("Post enviado para revisão! Obrigado por compartilhar!");
      setFormData({
        title: "",
        excerpt: "",
        content: "",
        gameNickname: "",
        gameId: "",
        authorName: user?.creatorName || user?.name || "",
        authorEmail: "",
        authorNick: "",
        category: "dicas",
        videoUrl: "",
      });
      setImageFile(null);
      setImagePreview("");
      setTimeout(() => setLocation("/blog"), 2000);
    } catch (error) {
      toast.error("Erro ao enviar post. Tente novamente.");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-12">
        <div className="container max-w-2xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Compartilhe Seu Conteúdo</h1>
            <p className="text-lg text-muted-foreground">
              Envie suas histórias, dicas, vídeos e batalhas. Após aprovação, seu conteúdo será destaque no nosso blog!
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Enviar Novo Post</CardTitle>
              <CardDescription>
                Preencha os campos abaixo para enviar seu conteúdo para revisão
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Tipo de Conteúdo */}
                <div>
                  <label className="block text-sm font-medium mb-2">Tipo de Conteúdo</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="dicas">Dicas e Guias</option>
                    <option value="historias">Histórias e Experiências</option>
                    <option value="batalhas">Batalhas e Gameplay</option>
                    <option value="videos">Vídeos</option>
                    <option value="booyah">Booyah!</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>

                {/* Identidade pública do criador */}
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-900 mb-2">Informações do Criador</h3>
                  {isAuthenticated ? (
                    <div className="flex items-center gap-3 mb-4 text-sm text-purple-900">
                      {user?.creatorAvatarUrl || user?.avatarUrl ? (
                        <img src={user.creatorAvatarUrl || user.avatarUrl || ""} alt="Perfil do criador" className="h-10 w-10 rounded-full object-cover" />
                      ) : <div className="h-10 w-10 rounded-full bg-purple-200" />}
                      <span>O avatar do seu perfil será usado automaticamente no blog.</span>
                    </div>
                  ) : (
                    <p className="text-sm text-purple-800 mb-4">Como visitante, informe os dados que serão usados para identificar o autor e receber notificações editoriais.</p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">{isAuthenticated ? "Nome público do criador" : "Seu nome *"}</label>
                      <Input
                        value={formData.authorName}
                        onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                        placeholder={isAuthenticated ? (user?.name || "Nome do perfil") : "Seu nome completo"}
                        required={!isAuthenticated}
                      />
                      {isAuthenticated && <p className="text-xs text-purple-700 mt-1">Pode personalizar sem alterar o seu nome de login.</p>}
                    </div>
                    {!isAuthenticated && (
                      <div>
                        <label className="block text-sm font-medium mb-2">E-mail para notificações *</label>
                        <Input
                          type="email"
                          value={formData.authorEmail}
                          onChange={(e) => setFormData({ ...formData, authorEmail: e.target.value })}
                          placeholder="voce@exemplo.com"
                          required
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium mb-2">Nick do Criador (opcional)</label>
                      <Input
                        value={formData.authorNick}
                        onChange={(e) => setFormData({ ...formData, authorNick: e.target.value })}
                        placeholder="Seu nick no jogo"
                      />
                    </div>
                  </div>
                </div>

                {/* Dados do Jogo */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Nick do Jogo</label>
                    <Input
                      value={formData.gameNickname}
                      onChange={(e) => setFormData({ ...formData, gameNickname: e.target.value })}
                      placeholder="Seu nick no jogo"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">ID do Jogo</label>
                    <Input
                      value={formData.gameId}
                      onChange={(e) => setFormData({ ...formData, gameId: e.target.value })}
                      placeholder="Seu ID no jogo"
                    />
                  </div>
                </div>

                {/* Título */}
                <div>
                  <label className="block text-sm font-medium mb-2">Título *</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Título do seu post"
                    required
                  />
                </div>

                {/* Resumo */}
                <div>
                  <label className="block text-sm font-medium mb-2">Resumo (Opcional)</label>
                  <Textarea
                    value={formData.excerpt}
                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                    placeholder="Um breve resumo do seu conteúdo"
                    rows={2}
                  />
                </div>

                {!isAuthenticated && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-900">
                    Para associar uma foto de perfil ao criador, entre na sua conta e configure-a no seu perfil. O envio como visitante continua disponível sem avatar.
                  </div>
                )}

                {/* Imagem */}
                {isAuthenticated ? (
                  <div>
                    <label className="block text-sm font-medium mb-2">Imagem do Post (Opcional)</label>
                    <DragDropUpload
                      onFileSelect={handleImageSelect}
                      accept="image/jpeg,image/png,image/webp"
                      maxSize={5 * 1024 * 1024}
                      label="Arraste a imagem ou clique para selecionar"
                      previewUrl={imagePreview}
                      onRemove={() => {
                        setImageFile(null);
                        setImagePreview("");
                      }}
                      compress={true}
                    />
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Visitantes podem adicionar um link de imagem no conteúdo; o upload direto fica disponível após o login.</p>
                )}

                {/* Link de Vídeo */}
                <div>
                  <label className="block text-sm font-medium mb-2">Link de Vídeo (Opcional)</label>
                  <Input
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    placeholder="Cole a URL do vídeo (YouTube, Vimeo, etc)"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Exemplo: https://www.youtube.com/watch?v=...
                  </p>
                </div>

                {/* Conteúdo */}
                <div>
                  <label className="block text-sm font-medium mb-2">Conteúdo *</label>
                  <Textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Escreva seu conteúdo aqui. Você pode usar markdown para formatação."
                    rows={10}
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Dica: Use **negrito**, *itálico*, `código` e # para títulos
                  </p>
                </div>

                {/* Botões */}
                <div className="flex gap-4">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="gap-2"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Enviar para Revisão
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation("/blog")}
                  >
                    Cancelar
                  </Button>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900">
                  <p className="font-medium mb-2">📝 Dicas para um bom post:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Seja claro e conciso</li>
                    <li>Inclua imagens para melhor visualização</li>
                    <li>Compartilhe suas experiências e aprendizados</li>
                    <li>Respeite os direitos autorais</li>
                    <li>Posts aprovados ganham destaque especial!</li>
                  </ul>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
