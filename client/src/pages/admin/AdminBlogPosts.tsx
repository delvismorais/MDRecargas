import { useState, useRef } from "react";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Trash2, Edit2, Upload, X, Eye, EyeOff, Eye as EyeIcon } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Streamdown } from "streamdown";
import VideoEmbed from "@/components/VideoEmbed";

export default function AdminBlogPosts() {
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [videoType, setVideoType] = useState<"link" | "upload">("link");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>("");
  const [showPreview, setShowPreview] = useState(false);
  
  // Refs para inputs de arquivo
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    excerpt: "",
    imageUrl: "",
    videoUrl: "",
    category: "notícias",
  });

  const postsQuery = trpc.blog.list.useQuery();
  const createPostMutation = trpc.blog.create.useMutation();
  const updatePostMutation = trpc.blog.update.useMutation();
  const deletePostMutation = trpc.blog.delete.useMutation();
  const toggleVisibilityMutation = trpc.blog.toggleVisibility.useMutation();
  const uploadImageMutation = trpc.upload.uploadImage.useMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Imagem muito grande. Máximo 5MB.");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    // Reset input para permitir selecionar o mesmo arquivo novamente
    e.target.value = "";
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        toast.error("Vídeo muito grande. Máximo 50MB.");
        return;
      }
      setVideoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setVideoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    // Reset input para permitir selecionar o mesmo arquivo novamente
    e.target.value = "";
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

  const handleSubmit = async () => {
    if (!formData.title || !formData.content) {
      toast.error("Preencha título e conteúdo");
      return;
    }

    setIsLoading(true);
    try {
      let imageUrl = formData.imageUrl;
      let videoUrl = formData.videoUrl;

      // Upload de imagem se fornecida
      if (imageFile) {
        try {
          const uploadData = await uploadFile(imageFile);
          imageUrl = uploadData.url;
        } catch (error) {
          toast.error("Erro ao fazer upload da imagem");
          console.error(error);
          return;
        }
      }

      // Upload de vídeo se fornecido
      if (videoFile && videoType === "upload") {
        try {
          const uploadData = await uploadFile(videoFile);
          videoUrl = uploadData.url;
        } catch (error) {
          toast.error("Erro ao fazer upload do vídeo");
          console.error(error);
          return;
        }
      }

      if (isEditing && editingId) {
        await updatePostMutation.mutateAsync({
          id: editingId,
          title: formData.title,
          content: formData.content,
          excerpt: formData.excerpt,
          imageUrl,
          videoUrl,
          category: formData.category,
        });
        toast.success("Post atualizado com sucesso!");
      } else {
        await createPostMutation.mutateAsync({
          title: formData.title,
          content: formData.content,
          excerpt: formData.excerpt,
          imageUrl,
          videoUrl,
          category: formData.category,
        });
        toast.success("Post criado com sucesso!");
      }
      
      resetForm();
      postsQuery.refetch();
    } catch (error) {
      toast.error("Erro ao salvar post");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      excerpt: "",
      imageUrl: "",
      videoUrl: "",
      category: "notícias",
    });
    setImageFile(null);
    setImagePreview("");
    setVideoFile(null);
    setVideoPreview("");
    setIsEditing(false);
    setEditingId(null);
    setShowPreview(false);
  };

  const handleEdit = (post: any) => {
    setFormData({
      title: post.title,
      content: post.content,
      excerpt: post.excerpt || "",
      imageUrl: post.imageUrl || "",
      videoUrl: post.videoUrl || "",
      category: post.category || "notícias",
    });
    setIsEditing(true);
    setEditingId(post.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (confirm("Tem certeza que deseja deletar este post?")) {
      try {
        await deletePostMutation.mutateAsync(id);
        toast.success("Post deletado com sucesso!");
        postsQuery.refetch();
      } catch (error) {
        toast.error("Erro ao deletar post");
      }
    }
  };

  const handleToggleVisibility = async (id: number, currentStatus: number) => {
    try {
      await toggleVisibilityMutation.mutateAsync({
        id,
        isPublished: currentStatus === 1 ? 0 : 1,
      });
      toast.success("Visibilidade alterada!");
      postsQuery.refetch();
    } catch (error) {
      toast.error("Erro ao alterar visibilidade");
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('pt-AO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Blog Posts</h1>
        </div>

        {/* Formulário */}
        <Card>
          <CardHeader>
            <CardTitle>{isEditing ? "Editar Post" : "Criar Novo Post"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Abas */}
              <div className="flex gap-2 border-b">
                <Button
                  type="button"
                  variant={showPreview ? "outline" : "default"}
                  onClick={() => setShowPreview(false)}
                >
                  Editar
                </Button>
                <Button
                  type="button"
                  variant={showPreview ? "default" : "outline"}
                  onClick={() => setShowPreview(true)}
                  className="gap-2"
                >
                  <EyeIcon className="h-4 w-4" />
                  Pré-visualizar
                </Button>
              </div>

              {!showPreview ? (
                <>
                  {/* Título */}
                  <div>
                    <Label htmlFor="title">Título *</Label>
                    <Input
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      placeholder="Título do post"
                    />
                  </div>

                  {/* Categoria */}
                  <div>
                    <Label htmlFor="category">Categoria</Label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="w-full border rounded-md p-2"
                    >
                      <option value="notícias">Notícias</option>
                      <option value="guias">Guias</option>
                      <option value="dicas">Dicas</option>
                      <option value="reviews">Reviews</option>
                      <option value="eventos">Eventos</option>
                    </select>
                  </div>

                  {/* Resumo */}
                  <div>
                    <Label htmlFor="excerpt">Resumo (Opcional)</Label>
                    <Textarea
                      id="excerpt"
                      name="excerpt"
                      value={formData.excerpt}
                      onChange={handleChange}
                      placeholder="Resumo breve do post"
                      rows={2}
                    />
                  </div>

                  {/* Imagem */}
                  <div>
                    <Label>Imagem do Post (Opcional)</Label>
                    <div className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 transition-colors"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      {imagePreview || formData.imageUrl ? (
                        <div>
                          <img 
                            src={imagePreview || formData.imageUrl} 
                            alt="Preview" 
                            className="w-full h-48 object-cover rounded-md mb-4" 
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setImageFile(null);
                              setImagePreview("");
                              setFormData(prev => ({ ...prev, imageUrl: "" }));
                            }}
                          >
                            <X className="h-4 w-4 mr-2" />
                            Remover Imagem
                          </Button>
                        </div>
                      ) : (
                        <div>
                          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground mb-2">Clique para selecionar ou arraste uma imagem</p>
                          <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                          />
                          <Button type="button" variant="outline" size="sm">
                            Selecionar Imagem
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Vídeo */}
                  <div>
                    <Label>Vídeo (Opcional)</Label>
                    <div className="space-y-3">
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            value="link"
                            checked={videoType === "link"}
                            onChange={(e) => setVideoType(e.target.value as "link" | "upload")}
                          />
                          Link do Vídeo (YouTube, Vimeo, etc)
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            value="upload"
                            checked={videoType === "upload"}
                            onChange={(e) => setVideoType(e.target.value as "link" | "upload")}
                          />
                          Upload de Vídeo
                        </label>
                      </div>

                      {videoType === "link" ? (
                        <Input
                          name="videoUrl"
                          value={formData.videoUrl}
                          onChange={handleChange}
                          placeholder="https://youtube.com/embed/..."
                        />
                      ) : (
                        <div className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 transition-colors"
                          onClick={() => videoInputRef.current?.click()}
                        >
                          {videoPreview || formData.videoUrl ? (
                            <div>
                              <video 
                                src={videoPreview || formData.videoUrl} 
                                className="w-full h-48 object-cover rounded-md mb-4"
                                controls
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setVideoFile(null);
                                  setVideoPreview("");
                                  setFormData(prev => ({ ...prev, videoUrl: "" }));
                                }}
                              >
                                <X className="h-4 w-4 mr-2" />
                                Remover Vídeo
                              </Button>
                            </div>
                          ) : (
                            <div>
                              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                              <p className="text-sm text-muted-foreground mb-2">Clique para selecionar ou arraste um vídeo</p>
                              <input
                                ref={videoInputRef}
                                type="file"
                                accept="video/*"
                                onChange={handleVideoChange}
                                className="hidden"
                              />
                              <Button type="button" variant="outline" size="sm">
                                Selecionar Vídeo
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Conteúdo */}
                  <div>
                    <Label htmlFor="content">Conteúdo *</Label>
                    <Textarea
                      id="content"
                      name="content"
                      value={formData.content}
                      onChange={handleChange}
                      placeholder="Conteúdo do post (suporta markdown)"
                      rows={10}
                    />
                  </div>

                  {/* Botões de Ação */}
                  <div className="flex gap-2">
                    <Button
                      onClick={handleSubmit}
                      disabled={isLoading}
                      className="gap-2"
                    >
                      {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                      {isEditing ? "Atualizar Post" : "Criar Post"}
                    </Button>
                    {isEditing && (
                      <Button
                        variant="outline"
                        onClick={resetForm}
                      >
                        Cancelar
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                // Pré-visualização
                <div className="space-y-6 border rounded-lg p-6 bg-muted/50">
                  <div>
                    <h2 className="text-3xl font-bold mb-4">{formData.title || "Título do post"}</h2>
                    
                    <div className="flex items-center gap-4 mb-6 text-sm text-muted-foreground">
                      <span>Admin</span>
                      <span>•</span>
                      <span>{formatDate(new Date())}</span>
                      {formData.category && (
                        <>
                          <span>•</span>
                          <span className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-xs">
                            {formData.category}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Imagem */}
                    {(imagePreview || formData.imageUrl) && (
                      <img
                        src={imagePreview || formData.imageUrl}
                        alt={formData.title}
                        className="w-full h-96 object-cover rounded-lg mb-6"
                      />
                    )}

                    {/* Vídeo */}
                    {(videoPreview || formData.videoUrl) && (
                      <div className="mb-6">
                        <VideoEmbed 
                          url={videoPreview || formData.videoUrl} 
                          title={formData.title}
                        />
                      </div>
                    )}

                    {/* Resumo */}
                    {formData.excerpt && (
                      <p className="text-xl text-muted-foreground mb-6 italic">
                        {formData.excerpt}
                      </p>
                    )}

                    {/* Conteúdo */}
                    <div className="prose prose-sm md:prose-base max-w-none">
                      <Streamdown>{formData.content || "Conteúdo do post aparecerá aqui..."}</Streamdown>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Posts */}
        <Card>
          <CardHeader>
            <CardTitle>Posts Existentes</CardTitle>
          </CardHeader>
          <CardContent>
            {postsQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : postsQuery.data && postsQuery.data.length > 0 ? (
              <div className="space-y-4">
                {postsQuery.data.map((post: any) => (
                  <div key={post.id} className="border rounded-lg p-4 flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold">{post.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(post.createdAt)} • {post.category}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleVisibility(post.id, post.isPublished)}
                      >
                        {post.isPublished ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(post)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(post.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">Nenhum post criado ainda</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
