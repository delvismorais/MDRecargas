import { useParams, Link } from "wouter";
import { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Eye } from "lucide-react";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function CreatorProfile() {
  const { id } = useParams<{ id: string }>();
  const creatorName = id;
  const postsQuery = trpc.blog.list.useQuery();

  if (!creatorName) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-lg">Criador não encontrado</p>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  if (postsQuery.isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  const decodedCreatorName = decodeURIComponent(creatorName);
  const creatorPosts = postsQuery.data?.filter(
    (post) => post.author.includes(decodedCreatorName) && post.isPublished === 1
  ) || [];

  const totalViews = creatorPosts.reduce((sum, post) => sum + post.viewCount, 0);
  const firstPost = creatorPosts[0];
  const avatarUrl = firstPost?.authorAvatarUrl;
  const initials = decodedCreatorName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    setSEOTags({
      title: `${decodedCreatorName} | Blog MD Recargas`,
      description: `Conheça os posts do criador ${decodedCreatorName}. ${creatorPosts.length} posts publicados com ${totalViews} visualizações.`,
      image: avatarUrl || DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), decodedCreatorName, 'criador', 'posts'],
    });
  }, [decodedCreatorName, creatorPosts.length, totalViews, avatarUrl]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container">
          {/* Perfil do Criador */}
          <div className="mb-12">
            <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
              <CardContent className="py-12">
                <div className="flex flex-col items-center text-center">
                  {/* Avatar */}
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={decodedCreatorName}
                      className="w-24 h-24 rounded-full object-cover mb-4 border-4 border-purple-200"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center mb-4 border-4 border-purple-200">
                      <span className="text-white text-2xl font-bold">{initials}</span>
                    </div>
                  )}

                  {/* Nome do Criador */}
                  <h1 className="text-3xl font-bold mb-2">{decodedCreatorName}</h1>

                  {/* Badge de Criador Destaque */}
                  <Badge className="mb-4 bg-purple-600 hover:bg-purple-700">
                    ⭐ Criador Destaque
                  </Badge>

                  {/* Estatísticas */}
                  <div className="grid grid-cols-2 gap-8 mt-8">
                    <div>
                      <p className="text-2xl font-bold text-purple-600">
                        {creatorPosts.length}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {creatorPosts.length === 1 ? "Post" : "Posts"}
                      </p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-600">
                        {totalViews.toLocaleString()}
                      </p>
                      <p className="text-sm text-muted-foreground">Visualizações</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Posts do Criador */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Posts do Criador</h2>

            {creatorPosts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-lg text-muted-foreground">
                    Este criador ainda não tem posts publicados
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {creatorPosts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`}>
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col">
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="w-full h-48 object-cover"
                        />
                      )}
                      <CardHeader>
                        <CardTitle className="line-clamp-2">{post.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="flex flex-col justify-between flex-1">
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                          {post.excerpt || post.content.substring(0, 100)}
                        </p>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                            </span>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Eye className="h-4 w-4" />
                              <span>{post.viewCount}</span>
                            </div>
                          </div>
                          <Button className="w-full" variant="outline">
                            Ler Completo →
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
