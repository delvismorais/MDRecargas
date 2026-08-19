import { useEffect, useMemo } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Eye, Heart, Loader2, UserRound } from "lucide-react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";

function decodeAuthorParam(value?: string) {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function CreatorProfile() {
  const { id } = useParams<{ id: string }>();
  const authorParam = decodeAuthorParam(id);
  const creatorQuery = trpc.blog.byAuthor.useQuery(authorParam, { enabled: Boolean(authorParam) });
  const posts = creatorQuery.data?.posts || [];
  const creatorName = creatorQuery.data?.authorName || authorParam;
  const firstPost = posts[0];
  const totalViews = posts.reduce((sum, post) => sum + (post.viewCount || 0), 0);
  const totalLikes = posts.reduce((sum, post) => sum + (post.likeCount || 0), 0);
  const categories = useMemo(() => Array.from(new Set(posts.map((post) => post.category).filter(Boolean))).slice(0, 4), [posts]);
  const initials = creatorName.split(/\s+/).filter(Boolean).map((word) => word[0]).join("").toUpperCase().slice(0, 2) || "MD";

  useEffect(() => {
    if (!authorParam) {
      setSEOTags(DEFAULT_SEO_CONFIG);
      return;
    }
    setSEOTags({
      title: `${creatorName} | Criador no Blog MD Recargas`,
      description: `Conheça os conteúdos publicados por ${creatorName} no blog da MD Recargas.`,
      image: creatorQuery.data?.avatarUrl || firstPost?.authorAvatarUrl || firstPost?.imageUrl || DEFAULT_SEO_CONFIG.image,
      url: window.location.href,
      type: "website",
      keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), creatorName, "criador", "autor", "blog"],
    });
  }, [authorParam, creatorName, creatorQuery.data?.avatarUrl, firstPost?.authorAvatarUrl, firstPost?.imageUrl]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="md-page-hero" style={{ backgroundImage: "url('/images/md-blog-gaming.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}>
        <div className="container w-full py-12 sm:py-16">
          <Link href="/blog" className="mb-8 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.15em] text-[#f5b721] transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Blog
          </Link>
          <div className="grid items-center gap-8 lg:grid-cols-[auto_1fr_auto]">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden border-4 border-[#f5b721] bg-[#171717] text-3xl font-black text-[#f5b721] shadow-[8px_8px_0_rgba(238,60,45,.75)] sm:h-36 sm:w-36 sm:text-4xl">
              {creatorQuery.data?.avatarUrl || firstPost?.authorAvatarUrl ? <img src={creatorQuery.data?.avatarUrl || firstPost?.authorAvatarUrl || ""} alt={creatorName} className="h-full w-full object-cover" /> : initials}
            </div>
            <div>
              <p className="mb-4 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]"><UserRound className="h-4 w-4" /> Perfil do criador</p>
              <h1 className="md-page-title break-words">{creatorName || "Criador MD"}</h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-white/72 sm:text-base">Conteúdos, dicas e histórias da comunidade publicados no universo gamer da MD Recargas.</p>
            </div>
            <div className="grid grid-cols-3 gap-2 border border-white/15 bg-black/25 p-3 text-center text-white backdrop-blur-sm sm:gap-4 sm:p-5">
              <div><p className="font-display text-2xl font-black text-[#f5b721] sm:text-3xl">{posts.length}</p><p className="text-[9px] font-black uppercase tracking-[.1em] text-white/60">Posts</p></div>
              <div><p className="font-display text-2xl font-black text-[#f5b721] sm:text-3xl">{totalViews.toLocaleString("pt-AO")}</p><p className="text-[9px] font-black uppercase tracking-[.1em] text-white/60">Views</p></div>
              <div><p className="font-display text-2xl font-black text-[#f5b721] sm:text-3xl">{totalLikes.toLocaleString("pt-AO")}</p><p className="text-[9px] font-black uppercase tracking-[.1em] text-white/60">Likes</p></div>
            </div>
          </div>
        </div>
      </section>

      <main className="md-page-wrap flex-1">
        <div className="container">
          <div className="mb-10 flex flex-col gap-4 border-b border-black/15 pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="md-section-kicker">Biblioteca do criador</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.86] tracking-[-.04em] sm:text-5xl">Publicações</h2></div>
            <div className="flex flex-wrap gap-2">{categories.map((category) => <span key={category} className="border border-black/15 bg-white px-3 py-2 text-[9px] font-black uppercase tracking-[.12em] text-black/55">{category}</span>)}</div>
          </div>

          {creatorQuery.isLoading ? <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-[#ee3c2d]" /></div> : !posts.length ? (
            <div className="md-prose-card py-20 text-center"><BookOpen className="mx-auto h-10 w-10 text-[#ee3c2d]" /><h2 className="mt-5 font-display text-3xl font-black uppercase">Nenhuma publicação ainda</h2><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-black/55">Este criador ainda não tem conteúdos publicados ou o perfil foi alterado.</p><Link href="/blog"><Button className="md-dark-button mt-7 h-11 rounded-none text-[10px] font-black uppercase tracking-[.13em]">Explorar o blog <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, index) => (
                <article key={post.id} className="group flex flex-col overflow-hidden border border-black/15 bg-[#fbfaf6] shadow-[6px_6px_0_rgba(23,23,23,.08)] transition-transform duration-200 hover:-translate-y-1">
                  <Link href={`/blog/post/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-[#171717]"><img src={post.imageUrl || "/images/md-blog-gaming.jpg"} alt={post.title} className="md-image-card h-full w-full object-cover opacity-80" /><span className="absolute left-4 top-4 bg-[#f5b721] px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[.13em] text-black">{post.category || "Novidades"}</span><span className="absolute bottom-4 right-4 bg-black/75 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[.12em] text-white">#{String(index + 1).padStart(2, "0")}</span></Link>
                  <div className="flex flex-1 flex-col p-5"><div className="flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[.08em] text-black/50"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-[#ee3c2d]" />{new Date(post.createdAt).toLocaleDateString("pt-AO", { year: "numeric", month: "short", day: "numeric" })}</span><span className="inline-flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" />{post.viewCount || 0}</span></div><Link href={`/blog/post/${post.slug}`}><h3 className="font-display mt-4 line-clamp-3 text-3xl font-black uppercase leading-[.88] tracking-[-.035em] transition-colors group-hover:text-[#ee3c2d]">{post.title}</h3></Link><p className="mt-4 line-clamp-3 text-sm leading-6 text-black/60">{post.excerpt || `${post.content || ""}`.slice(0, 180)}</p><div className="mt-auto flex items-center justify-between border-t border-black/10 pt-5"><Link href={`/blog/autor/${encodeURIComponent(post.author)}`} className="inline-flex max-w-[65%] items-center gap-2 truncate text-[10px] font-black uppercase tracking-[.11em] text-black/60 hover:text-[#ee3c2d]"><UserRound className="h-3.5 w-3.5 shrink-0" />{post.author}</Link><Link href={`/blog/post/${post.slug}`} className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[.13em]">Ler <ArrowRight className="h-3.5 w-3.5" /></Link></div></div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
