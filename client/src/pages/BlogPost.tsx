import { Link, useParams } from "wouter";
import { setSEOTags, addStructuredData, createBlogPostSchema, DEFAULT_SEO_CONFIG } from "..//lib/seo";
import { APP_TITLE } from "..//const";
import { trpc } from "..//lib/trpc";
import { Skeleton } from "..//components/ui/skeleton";
import { Button } from "..//components/ui/button";
import { useEffect } from "react";
import { ArrowLeft, Calendar, User, Eye } from "lucide-react";
import Header from "..//components/Header";
import Footer from "..//components/Footer";
import { Streamdown } from 'streamdown';
import VideoEmbed from '@/components/VideoEmbed';
import PostLikes from "..//components/PostLikes";
import BlogComments from "..//components/BlogComments";
import ShareButtons from "..//components/ShareButtons";

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, isLoading, error } = trpc.blog.getBySlug.useQuery(slug || "");

  useEffect(() => {
    if (post) {
      const postDescription = post.excerpt || post.content.substring(0, 150) + '...';
      const postImageUrl = post.imageUrl || DEFAULT_SEO_CONFIG.image;
      const postUrl = window.location.href;
      const postKeywords = [...(DEFAULT_SEO_CONFIG.keywords || []), post.title, post.category || "", post.author].filter(Boolean);

      setSEOTags({
        title: `${post.title} - Blog ${APP_TITLE}`,
        description: postDescription,
        image: postImageUrl,
        url: postUrl,
        type: 'article',
        keywords: postKeywords,
      });

      addStructuredData(createBlogPostSchema({
        title: post.title,
        description: postDescription,
        image: postImageUrl,
        author: post.author,
        publishedDate: post.createdAt.toISOString(),
        modifiedDate: post.updatedAt.toISOString(),
      }));
    } else {
      setSEOTags(DEFAULT_SEO_CONFIG);
    }
  }, [post]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12">
          <div className="max-w-3xl mx-auto">
            <Skeleton className="h-12 w-3/4 mb-4" />
            <Skeleton className="h-6 w-1/2 mb-8" />
            <Skeleton className="h-96 w-full mb-8" />
            <Skeleton className="h-4 w-full mb-4" />
            <Skeleton className="h-4 w-full mb-4" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-12">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl font-bold mb-4">Post não encontrado</h1>
            <p className="text-muted-foreground mb-8">Desculpe, o post que você está procurando não existe.</p>
            <Link href="/blog">
              <Button className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Voltar ao Blog
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const formattedDate = new Date(post.createdAt).toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Article Content */}
        <article className="container py-12">
          <div className="max-w-3xl mx-auto">
            {/* Back Button */}
            <Link href="/blog">
              <Button variant="ghost" className="gap-2 mb-8">
                <ArrowLeft className="h-4 w-4" />
                Voltar ao Blog
              </Button>
            </Link>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl font-bold mb-4">{post.title}</h1>

            {/* Meta Information */}
            <div className="flex flex-wrap gap-6 text-muted-foreground mb-8 pb-8 border-b">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <time dateTime={post.createdAt.toString()}>
                  {formattedDate}
                </time>
              </div>
              <div className="flex items-center gap-3">
                {/* Avatar do Criador */}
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
                  <span className="text-purple-600 font-medium hover:underline cursor-pointer">{post.author}</span>
                </Link>
                {post.author && post.author.includes('(') && (
                  <span className="ml-2 inline-block bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                    ⭐ Criador Destaque
                  </span>
                )}
              </div>
              {post.category && (
                <div className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                  {post.category}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span>{post.viewCount} visualizações</span>
              </div>
              <PostLikes postId={post.id} initialLikes={post.likeCount} />
            </div>

            {/* Imagem Principal */}
            {post.imageUrl && (
              <div className="w-full rounded-lg overflow-hidden mb-8">
                <img 
                  src={post.imageUrl} 
                  alt={post.title}
                  className="w-full h-auto object-cover max-h-96"
                />
              </div>
            )}

            {/* Excerpt */}
            {post.excerpt && (
              <p className="text-xl text-muted-foreground mb-8 italic">
                {post.excerpt}
              </p>
            )}

            {/* Vídeo */}
            {post.videoUrl && (
              <div className="mb-8">
                <VideoEmbed url={post.videoUrl} title={post.title} />
              </div>
            )}

            {/* Content */}
            <div className="prose prose-sm md:prose-base max-w-none">
              <Streamdown>{post.content}</Streamdown>
            </div>

            {/* Compartilhamento */}
            <div className="border-t border-b py-4 my-8">
              <ShareButtons 
                title={post.title} 
                url={typeof window !== 'undefined' ? window.location.href : ''}
                excerpt={post.excerpt || undefined}
              />
            </div>

            {/* Comentários */}
            <BlogComments postId={post.id} />
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
