import { setSEOTags, addStructuredData, createBlogPostSchema, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { APP_TITLE } from "@/const";
import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { ArrowLeft, Calendar, User, Eye } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Streamdown } from 'streamdown';
import VideoEmbed from '@/components/VideoEmbed';
import PostLikes from "@/components/PostLikes";
import BlogComments from "@/components/BlogComments";
import ShareButtons from "@/components/ShareButtons";
import { Link, useParams } from "wouter";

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
      <div className="min-h-screen flex flex-col md-legacy-page">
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
      <div className="min-h-screen flex flex-col md-legacy-page">
        <Header />
        <main className="flex-1 container py-12">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl font-bold mb-4">Post não encontrado</h1>
            <p className="text-muted-foreground mb-8">Desculpe, o post que você está procurando não existe.</p>
            <Link href="/blog">
              <Button className="gap-2 rounded-none bg-[#171717] text-white hover:bg-[#ee3c2d]">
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
    <div className="min-h-screen flex flex-col md-legacy-page">
      <Header />
      <div className="md-page-hero">
        <div className="container py-12 md:py-16">
          <Link href="/blog" className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.15em] text-[#f5b721] hover:text-white transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Blog
          </Link>
          <div className="max-w-4xl">
            {post.category && (
              <span className="inline-block bg-[#f5b721] text-black px-3 py-1 text-[9px] font-black uppercase tracking-[.14em] mb-4">
                {post.category}
              </span>
            )}
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-[-.045em] text-white leading-[.88]">
              {post.title}
            </h1>
          </div>
        </div>
      </div>
      
      <main className="flex-1">
        <article className="container py-10 md:py-16">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-6 border-b border-black/15 pb-8 mb-10 text-xs font-bold text-black/60">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#ee3c2d]" />
                  <time dateTime={post.createdAt.toString()}>
                    {formattedDate}
                  </time>
                </div>
                <div className="flex items-center gap-3">
                  {post.authorAvatarUrl ? (
                    <img
                      src={post.authorAvatarUrl}
                      alt={post.author}
                      className="h-8 w-8 rounded-none object-cover border border-black/20"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center bg-[#171717] text-[#f5b721] text-xs font-black">
                      {post.author.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <Link href={`/blog/autor/${encodeURIComponent(post.author)}`} className="text-[#171717] font-black uppercase tracking-wider transition-colors hover:text-[#ee3c2d] hover:underline">{post.author}</Link>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 bg-black/5 px-3 py-1.5 text-xs font-bold">
                  <Eye className="h-4 w-4 text-[#ee3c2d]" />
                  <span>{post.viewCount} visualizações</span>
                </div>
                <PostLikes postId={post.id} initialLikes={post.likeCount} />
              </div>
            </div>

            {post.imageUrl && (
              <div className="mb-10 overflow-hidden border border-black/20 bg-[#e9e5da]">
                <img 
                  src={post.imageUrl} 
                  alt={post.title}
                  className="h-auto w-full object-cover max-h-[480px]"
                />
              </div>
            )}

            {post.excerpt && (
              <div className="mb-10 border-l-4 border-[#ee3c2d] bg-[#f2efe7] p-6 text-lg font-semibold italic text-[#171717] leading-8">
                {post.excerpt}
              </div>
            )}

            {post.videoUrl && (
              <div className="mb-10 border border-black/25">
                <VideoEmbed url={post.videoUrl} title={post.title} />
              </div>
            )}

            <div className="md-prose-card p-6 sm:p-10 text-base leading-9 text-[#171717]/85">
              <Streamdown>{post.content}</Streamdown>
            </div>

            <div className="my-10 border-y border-black/15 py-6">
              <ShareButtons 
                title={post.title} 
                url={typeof window !== 'undefined' ? window.location.href : ''}
                excerpt={post.excerpt || undefined}
              />
            </div>

            <div className="mt-12">
              <BlogComments postId={post.id} />
            </div>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
