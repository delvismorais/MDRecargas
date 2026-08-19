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
  const { slug: categorySlug } = useParams<{ slug: string }>();
  const category = (() => { try { return decodeURIComponent(categorySlug || ""); } catch { return categorySlug || ""; } })();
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
    <div className="min-h-screen flex flex-col md-legacy-page">
      <Header />
      <div className="md-page-hero">
        <div className="container py-12 md:py-16">
          <Link href="/blog" className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.15em] text-[#f5b721] hover:text-white transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Blog
          </Link>
          <div className="max-w-4xl">
            <span className="inline-block bg-[#f5b721] text-black px-3 py-1 text-[9px] font-black uppercase tracking-[.14em] mb-4">
              Categoria
            </span>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-[-.045em] text-white leading-[.88]">
              {category}
            </h1>
          </div>
        </div>
      </div>
      
      <main className="container py-12 md:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 flex items-center justify-between border-b border-black/15 pb-6">
            <p className="text-xs font-black uppercase tracking-[.15em] text-black/55">
              {posts.length} post{posts.length !== 1 ? 's' : ''} encontrado{posts.length !== 1 ? 's' : ''}
            </p>
            <Link href="/blog" className="text-xs font-bold uppercase tracking-[.12em] text-[#ee3c2d] hover:underline">
              Ver todo o blog
            </Link>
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
                        <Link href={`/blog/autor/${encodeURIComponent(post.author)}`}>
                          <span className="text-purple-600 font-medium hover:underline cursor-pointer text-sm">
                            {post.author}
                          </span>
                        </Link>
                      </div>

                      <p className="text-gray-600 mb-4 line-clamp-3">
                        {post.excerpt || post.content.substring(0, 200)}...
                      </p>

                      <div className="flex items-center justify-between">
                        <Link href={`/blog/post/${post.slug}`}>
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
