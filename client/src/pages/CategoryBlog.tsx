import { useParams, Link } from "wouter";
import { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Eye, Calendar } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PostLikes from "@/components/PostLikes";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

export default function CategoryBlog() {
  const { category } = useParams<{ category: string }>();
  const { data: allPosts, isLoading } = trpc.blog.list.useQuery();

  const posts = allPosts?.filter(post => 
    post.isPublished && 
    post.category?.toLowerCase() === category?.toLowerCase()
  ) || [];

  useEffect(() => {
    setSEOTags({
      title: `${category} | Blog Morásio Digital`,
      description: `Leia todos os posts da categoria ${category}. Dicas, notícias e guias sobre ${category} no blog da Morásio Digital.`,
      image: DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: 'website',
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), category, 'blog', 'posts'],
    });
  }, [category]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12">
          <div className="max-w-4xl mx-auto">
            <Skeleton className="h-12 w-3/4 mb-8" />
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 container py-12">
        <div className="max-w-4xl mx-auto">
          {/* Voltar */}
          <Link href="/blog">
            <Button variant="ghost" className="gap-2 mb-8">
              <ArrowLeft className="h-4 w-4" />
              Voltar ao Blog
            </Button>
          </Link>

          {/* Título */}
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              {category}
            </h1>
            <p className="text-gray-600 text-lg">
              {posts.length} post{posts.length !== 1 ? 's' : ''} encontrado{posts.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Posts */}
          {posts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-lg text-gray-600">Nenhum post encontrado nesta categoria</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {posts.map(post => (
                <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    {post.imageUrl && (
                      <div className="h-48 bg-muted overflow-hidden">
                        <img 
                          src={post.imageUrl} 
                          alt={post.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      {post.category && (
                        <div className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-sm mb-3">
                          {post.category}
                        </div>
                      )}
                      
                      <h3 className="text-xl font-bold mb-2 line-clamp-2">{post.title}</h3>
                      
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <time dateTime={post.createdAt.toString()}>
                            {new Date(post.createdAt).toLocaleDateString("pt-BR")}
                          </time>
                        </div>
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4" />
                          <span>{post.viewCount} visualizações</span>
                        </div>
                      </div>

                      {/* Avatar do Criador */}
                      <div className="flex items-center gap-2 mb-4 pb-4 border-b">
                        {post.authorAvatarUrl ? (
                          <img
                            src={post.authorAvatarUrl}
                            alt={post.author}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center text-white text-xs font-bold">
                            {post.author.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <Link href={`/creator/${encodeURIComponent(post.author.split('(')[0].trim())}`}>
                          <span className="text-purple-600 font-medium hover:underline cursor-pointer text-sm">
                            {post.author}
                          </span>
                        </Link>
                      </div>

                      <p className="text-gray-600 mb-4 line-clamp-3">
                        {post.excerpt || post.content.substring(0, 200)}...
                      </p>

                      <div className="flex items-center justify-between">
                        <Link href={`/blog/${post.slug}`}>
                          <Button className="gap-2">Ver Mais <span>→</span></Button>
                        </Link>
                        <PostLikes postId={post.id} initialLikes={post.likeCount} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
