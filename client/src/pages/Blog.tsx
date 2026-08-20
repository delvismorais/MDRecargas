import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { ArrowRight, BookOpen, CalendarDays, Eye, Filter, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { Link } from "wouter";
import PostLikes from "@/components/PostLikes";
import { setSEOTags, DEFAULT_SEO_CONFIG } from "@/lib/seo";
import { motion } from "framer-motion";
import { RECARGUINHA_POSES } from "@/lib/mascot";

const dateFilters = [
  { value: "week", label: "Última semana" },
  { value: "month", label: "Último mês" },
  { value: "year", label: "Último ano" },
];

export default function Blog() {
  const postsQuery = trpc.blog.list.useQuery();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setSEOTags({ title: "Novidades | MD Recargas", description: "Dicas, guias e novidades para melhorar cada partida.", image: DEFAULT_SEO_CONFIG.image, url: window.location.href, type: "website", keywords: [...(DEFAULT_SEO_CONFIG.keywords || []), "blog", "dicas", "guias", "notícias"] });
  }, []);

  const formatDate = (date: Date) => new Date(date).toLocaleDateString("pt-AO", { year: "numeric", month: "short", day: "numeric" });
  const allPosts = useMemo(() => (postsQuery.data || []).filter((post: any) => post.isPublished), [postsQuery.data]);
  const categories = useMemo(() => Array.from(new Set(allPosts.map((post: any) => post.category).filter(Boolean))) as string[], [allPosts]);
  const authors = useMemo(() => Array.from(new Set(allPosts.map((post: any) => post.author).filter(Boolean))) as string[], [allPosts]);

  const filteredPosts = useMemo(() => allPosts.filter((post: any) => {
    const needle = searchQuery.toLowerCase();
    const matchesSearch = !needle || [post.title, post.content, post.author, post.excerpt].filter(Boolean).some((value: string) => value.toLowerCase().includes(needle));
    const date = new Date(post.createdAt);
    const now = new Date();
    const rangeDays = selectedDateRange === "week" ? 7 : selectedDateRange === "month" ? 30 : selectedDateRange === "year" ? 365 : null;
    const matchesDate = !rangeDays || date >= new Date(now.getTime() - rangeDays * 86400000);
    return matchesSearch && (!selectedCategory || post.category === selectedCategory) && (!selectedAuthor || post.author === selectedAuthor) && matchesDate;
  }), [allPosts, searchQuery, selectedCategory, selectedAuthor, selectedDateRange]);

  const activeFilters = [selectedCategory, selectedAuthor, selectedDateRange].filter(Boolean).length;
  const featuredPost = filteredPosts[0];
  const gridPosts = featuredPost ? filteredPosts.slice(1) : [];
  const clearFilters = () => { setSearchQuery(""); setSelectedCategory(null); setSelectedAuthor(null); setSelectedDateRange(null); };

  const PostMeta = ({ post }: { post: any }) => <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold uppercase tracking-[.09em] text-black/52"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-[#ee3c2d]" />{formatDate(post.createdAt)}</span><span className="inline-flex items-center gap-1.5">Por {post.author || "MD Recargas"}</span></div>;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="md-page-hero" style={{ backgroundImage: "url('/images/md-banner-fast-delivery.jpg')", backgroundSize: "cover", backgroundPosition: "center" }}>
          <div className="container grid w-full items-center gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_280px]"><motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }} className="max-w-3xl"><p className="mb-4 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.17em] text-[#f5b721]"><BookOpen className="h-4 w-4" /> Conteúdo para jogadores</p><h1 className="md-page-title">Dicas que<br /><span className="text-[#f5b721]">movem a partida.</span></h1><p className="mt-6 max-w-xl text-sm leading-7 text-white/74 sm:text-base">Guias, novidades e histórias da comunidade para ajudar você a escolher, carregar e jogar melhor.</p></motion.div><div className="flex justify-end"><div className="md-float"><img src={RECARGUINHA_POSES.blogHero} alt="Recarguinha a explorar novidades do blog" className="md-mascot-interactive h-[280px] w-[230px] object-contain object-right opacity-95 drop-shadow-[0_18px_20px_rgba(0,0,0,.3)] sm:h-[340px] sm:w-[280px]" loading="eager" /></div></div></div>
        </section>

        <section className="md-page-wrap"><div className="container">
          <div className="mb-10 flex flex-col gap-5 border-b border-black/15 pb-7 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="md-section-kicker">Central de novidades</p><h2 className="font-display mt-2 text-4xl font-black uppercase leading-[.86] tracking-[-.04em] sm:text-5xl">Explore o blog MD</h2></div>
            <Link href="/blog/enviar"><Button className="md-dark-button h-12 w-full rounded-none px-5 text-[10px] font-black uppercase tracking-[.13em] sm:w-auto">Enviar publicação <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>

          <div className="grid gap-3 border border-black/15 bg-[#fbfaf6] p-3 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/45" /><Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Pesquisar por título, autor ou assunto..." className="h-12 border-0 bg-transparent pl-11 pr-11 shadow-none focus-visible:ring-0" />{searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-black/45 hover:text-black" aria-label="Limpar pesquisa"><X className="h-4 w-4" /></button>}</div>
            <div className="flex gap-2"><Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="h-12 flex-1 rounded-none border-black/15 px-4 text-[10px] font-black uppercase tracking-[.12em] hover:bg-[#f5b721] hover:text-black lg:flex-none"><SlidersHorizontal className="mr-2 h-4 w-4" />Filtros{activeFilters ? ` (${activeFilters})` : ""}</Button>{(searchQuery || activeFilters > 0) && <Button variant="ghost" onClick={clearFilters} className="h-12 rounded-none text-[10px] font-black uppercase tracking-[.1em]">Limpar</Button>}</div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">{categories.map((category) => <button key={category} onClick={() => setSelectedCategory(selectedCategory === category ? null : category)} className={selectedCategory === category ? "bg-[#ee3c2d] px-3 py-2 text-[10px] font-black uppercase tracking-[.12em] text-white" : "border border-black/15 bg-white px-3 py-2 text-[10px] font-black uppercase tracking-[.12em] text-black/55 transition-colors hover:border-[#ee3c2d] hover:text-[#ee3c2d]"}>{category}</button>)}</div>

          {showFilters && <div className="md-prose-card mt-5 grid gap-6 p-5 md:grid-cols-2"><div><p className="mb-3 text-[10px] font-black uppercase tracking-[.14em] text-black/52">Autor</p><div className="flex flex-wrap gap-2">{authors.map((author) => <button key={author} onClick={() => setSelectedAuthor(selectedAuthor === author ? null : author)} className={selectedAuthor === author ? "bg-[#171717] px-3 py-2 text-xs font-semibold text-white" : "border border-black/15 px-3 py-2 text-xs font-semibold text-black/65 hover:border-black"}>{author}</button>)}</div></div><div><p className="mb-3 text-[10px] font-black uppercase tracking-[.14em] text-black/52">Período</p><div className="flex flex-wrap gap-2">{dateFilters.map((filter) => <button key={filter.value} onClick={() => setSelectedDateRange(selectedDateRange === filter.value ? null : filter.value)} className={selectedDateRange === filter.value ? "bg-[#f5b721] px-3 py-2 text-xs font-bold text-black" : "border border-black/15 px-3 py-2 text-xs font-semibold text-black/65 hover:border-black"}>{filter.label}</button>)}</div></div></div>}

          {postsQuery.isLoading ? <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-[#ee3c2d]" /></div> : featuredPost ? <>
            <article className="group relative mt-10 grid overflow-hidden border border-black/15 bg-[#171717] text-white lg:grid-cols-[1.05fr_.95fr]">
              <div className="relative min-h-[290px] overflow-hidden"><img src={featuredPost.imageUrl || "/images/md-blog-gaming.jpg"} alt={featuredPost.title} className="md-image-card absolute inset-0 h-full w-full object-cover opacity-80" /><div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-black/45" /></div>
              <div className="relative flex flex-col justify-center p-7 sm:p-10"><span className="mb-5 inline-flex w-fit bg-[#f5b721] px-3 py-2 text-[9px] font-black uppercase tracking-[.15em] text-black">Em destaque{featuredPost.category ? ` · ${featuredPost.category}` : ""}</span><PostMeta post={featuredPost} /><h3 className="font-display mt-5 text-4xl font-black uppercase leading-[.86] tracking-[-.04em] sm:text-5xl">{featuredPost.title}</h3><p className="mt-5 max-w-lg text-sm leading-7 text-white/70">{featuredPost.excerpt || `${featuredPost.content || ""}`.slice(0, 210)}</p><Link href={`/blog/post/${featuredPost.slug}`} className="mt-7 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.14em] text-[#f5b721]">Ler publicação <ArrowRight className="h-4 w-4" /></Link></div>
            </article>

            {gridPosts.length > 0 && <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{gridPosts.map((post: any, index) => <motion.article key={post.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .45, delay: index * .05 }} className="group flex flex-col overflow-hidden border border-black/15 bg-[#fbfaf6] shadow-[6px_6px_0_rgba(23,23,23,.08)]"><Link href={`/blog/post/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-[#171717]"><img src={post.imageUrl || "/images/md-blog-gaming.jpg"} alt={post.title} className="md-image-card h-full w-full object-cover opacity-75" /><span className="absolute left-4 top-4 bg-[#f5b721] px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[.13em] text-black">{post.category || "Novidades"}</span></Link><div className="flex flex-1 flex-col p-5"><PostMeta post={post} /><Link href={`/blog/post/${post.slug}`}><h3 className="font-display mt-4 text-3xl font-black uppercase leading-[.88] tracking-[-.035em] transition-colors group-hover:text-[#ee3c2d]">{post.title}</h3></Link><p className="mt-4 line-clamp-3 text-sm leading-6 text-black/60">{post.excerpt || `${post.content || ""}`.slice(0, 180)}</p><div className="mt-auto flex items-center justify-between border-t border-black/10 pt-5"><Link href={`/blog/post/${post.slug}`} className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[.13em]">Ler <ArrowRight className="h-3.5 w-3.5" /></Link><div className="flex items-center gap-3"><PostLikes postId={post.id} initialLikes={post.likeCount} /><span className="inline-flex items-center gap-1 text-xs text-black/50"><Eye className="h-3.5 w-3.5" />{post.viewCount || 0}</span></div></div></div></motion.article>)}</div>}
          </> : <div className="md-prose-card mt-10 py-20 text-center"><Filter className="mx-auto h-8 w-8 text-[#ee3c2d]" /><p className="mt-4 text-lg font-semibold">Nenhuma publicação encontrada.</p><p className="mt-1 text-sm text-black/55">Ajuste a pesquisa ou remova os filtros para continuar.</p><Button onClick={clearFilters} className="md-gold-button mt-6 h-11 rounded-none text-[10px] font-black uppercase tracking-[.13em]">Limpar filtros</Button></div>}
        </div></section>
      </main>
      <Footer />
    </div>
  );
}
