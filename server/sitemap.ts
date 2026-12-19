import { type Express } from "express";
import { getDb } from "./db";
import { products, categories, blogPosts } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";

const DOMAIN = "https://recargas.morasio.online";

type SitemapEntry = {
  url: string;
  title: string;
  description?: string;
};

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderSitemapPage(groups: { title: string; description: string; entries: SitemapEntry[] }[], total: number) {
  const sections = groups
    .filter((group) => group.entries.length > 0)
    .map((group, index) => `
      <section class="section" aria-labelledby="section-${index}">
        <div class="section-heading">
          <div>
            <p class="eyebrow">SECÇÃO ${String(index + 1).padStart(2, "0")}</p>
            <h2 id="section-${index}">${escapeHtml(group.title)}</h2>
            <p class="section-description">${escapeHtml(group.description)}</p>
          </div>
          <span class="count">${group.entries.length} ${group.entries.length === 1 ? "página" : "páginas"}</span>
        </div>
        <div class="link-grid">
          ${group.entries.map((entry) => `
            <a class="link-card" href="${escapeHtml(entry.url)}">
              <span class="link-icon" aria-hidden="true">↗</span>
              <span class="link-copy">
                <strong>${escapeHtml(entry.title)}</strong>
                <small>${escapeHtml(entry.description || new URL(entry.url).pathname)}</small>
              </span>
            </a>
          `).join("")}
        </div>
      </section>
    `)
    .join("");

  return `<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#171717">
  <meta name="description" content="Explore as páginas, produtos, categorias e artigos da MD Recargas. Encontre rapidamente o que procura.">
  <link rel="canonical" href="${DOMAIN}/mapa-do-site">
  <link rel="icon" type="image/png" href="/logo2.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <title>Mapa do Site | MD Recargas</title>
  <style>
    :root{color-scheme:dark;--ink:#171717;--panel:#202020;--panel2:#262626;--paper:#f8f6f0;--muted:#aaa69d;--gold:#f5b721;--gold2:#d99700;--red:#ee3c2d;--line:rgba(255,255,255,.1)}
    *{box-sizing:border-box}
    html{scroll-behavior:smooth}
    body{margin:0;background:var(--ink);color:var(--paper);font-family:Manrope,Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.55}
    a{color:inherit}
    .shell{width:min(1120px,calc(100% - 40px));margin:0 auto}
    .topbar{border-bottom:1px solid var(--line);background:rgba(23,23,23,.92)}
    .topbar-inner{min-height:76px;display:flex;align-items:center;justify-content:space-between;gap:20px}
    .brand{display:flex;align-items:center;gap:12px;text-decoration:none;font-weight:900;letter-spacing:-.04em}
    .brand img{width:42px;height:42px;object-fit:contain}
    .brand-name{font-size:1.08rem}
    .brand-name span{color:var(--gold)}
    .back-link{font-size:.85rem;color:var(--muted);text-decoration:none}
    .back-link:hover{color:var(--gold)}
    .hero{position:relative;overflow:hidden;padding:76px 0 58px;border-bottom:1px solid var(--line);background:radial-gradient(ellipse at 85% 15%,rgba(245,183,33,.16),transparent 35%),radial-gradient(ellipse at 5% 100%,rgba(238,60,45,.13),transparent 32%),linear-gradient(135deg,#171717,#202020 65%,#171717)}
    .hero:after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.12;background-image:linear-gradient(rgba(255,255,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.12) 1px,transparent 1px);background-size:42px 42px;mask-image:linear-gradient(to bottom,black,transparent)}
    .hero-content{position:relative;z-index:1;max-width:760px}
    .eyebrow{margin:0 0 12px;color:var(--gold);font-size:.7rem;font-weight:900;letter-spacing:.2em;text-transform:uppercase}
    h1{margin:0;font-family:"Barlow Condensed",Impact,"Arial Narrow",sans-serif;font-size:clamp(3.1rem,8vw,6.3rem);font-weight:900;line-height:.88;letter-spacing:-.045em;text-transform:uppercase}
    h1 span{color:var(--gold)}
    .hero-copy{max-width:600px;margin:22px 0 0;color:#c8c4bb;font-size:1rem}
    .stats{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}
    .stat{display:flex;align-items:center;gap:9px;padding:9px 13px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.04);font-size:.78rem;color:#e5e1d8}
    .stat strong{color:var(--gold);font-size:.95rem}
    main{padding:34px 0 76px}
    .toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:28px}
    .toolbar-label{color:var(--muted);font-size:.82rem}
    .search-wrap{position:relative;width:min(100%,380px)}
    .search-wrap input{width:100%;padding:13px 16px 13px 42px;border:1px solid var(--line);border-radius:12px;outline:none;background:#222;color:var(--paper);font:inherit;font-size:.88rem}
    .search-wrap input:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(245,183,33,.12)}
    .search-wrap span{position:absolute;left:15px;top:50%;transform:translateY(-50%);color:var(--gold)}
    .section{margin:0 0 38px;scroll-margin-top:24px}
    .section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:16px}
    .section-heading .eyebrow{margin-bottom:5px;font-size:.62rem}
    h2{margin:0;font-family:"Barlow Condensed",Impact,"Arial Narrow",sans-serif;font-size:2rem;line-height:1;text-transform:uppercase;letter-spacing:-.02em}
    .section-description{margin:7px 0 0;color:var(--muted);font-size:.82rem}
    .count{flex-shrink:0;padding:6px 10px;border-radius:999px;background:rgba(245,183,33,.1);color:var(--gold);font-size:.72rem;font-weight:800}
    .link-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .link-card{display:flex;align-items:center;gap:13px;min-width:0;padding:14px 15px;border:1px solid var(--line);border-radius:13px;background:linear-gradient(135deg,var(--panel),#1d1d1d);text-decoration:none;transition:transform .2s,border-color .2s,background .2s}
    .link-card:hover{transform:translateY(-2px);border-color:rgba(245,183,33,.55);background:var(--panel2)}
    .link-icon{display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;border-radius:10px;background:rgba(245,183,33,.12);color:var(--gold);font-size:1.1rem;font-weight:900}
    .link-copy{display:grid;gap:3px;min-width:0}
    .link-copy strong{font-size:.88rem;font-weight:800;overflow-wrap:anywhere}
    .link-copy small{color:var(--muted);font-size:.72rem;overflow-wrap:anywhere}
    .empty{display:none;padding:28px;border:1px dashed var(--line);border-radius:14px;color:var(--muted);text-align:center}
    .footer{border-top:1px solid var(--line);padding:24px 0 34px;color:var(--muted);font-size:.76rem}
    .footer-inner{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .footer strong{color:var(--paper)}
    @media(max-width:680px){.shell{width:min(100% - 28px,1120px)}.hero{padding:58px 0 42px}.toolbar{align-items:stretch;flex-direction:column}.search-wrap{width:100%}.link-grid{grid-template-columns:1fr}.section-heading{align-items:flex-start}.topbar-inner{min-height:66px}.back-link{font-size:.75rem}}
    @media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;transition:none!important}}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="shell topbar-inner">
      <a class="brand" href="/">
        <img src="/logo2.png" alt="MD Recargas">
        <span class="brand-name">MD <span>RECARGAS</span></span>
      </a>
      <a class="back-link" href="/">← Voltar à loja</a>
    </div>
  </header>
  <section class="hero">
    <div class="shell hero-content">
      <p class="eyebrow">ENCONTRE O SEU CAMINHO</p>
      <h1>MAPA DO <span>SITE</span></h1>
      <p class="hero-copy">Todos os caminhos da MD Recargas num só lugar. Explore a loja, descubra produtos, consulte artigos e encontre as páginas de apoio.</p>
      <div class="stats">
        <span class="stat"><strong>${total}</strong> páginas disponíveis</span>
        <span class="stat"><strong>${groups.filter((g) => g.entries.length > 0).length}</strong> secções</span>
        <span class="stat">Atualizado automaticamente</span>
      </div>
    </div>
  </section>
  <main class="shell">
    <div class="toolbar">
      <span class="toolbar-label">NAVEGUE PELAS SECÇÕES DA MD RECARGAS</span>
      <label class="search-wrap"><span aria-hidden="true">⌕</span><input id="site-search" type="search" placeholder="Pesquisar página ou produto..." aria-label="Pesquisar no mapa do site"></label>
    </div>
    <div id="sections">${sections}</div>
    <div class="empty" id="empty-state">Não encontrámos páginas com esse termo. Experimente outra pesquisa.</div>
  </main>
  <footer class="footer">
    <div class="shell footer-inner">
      <span><strong>MD Recargas</strong> · Uma marca Morásio Digital</span>
      <span>Mapa de navegação · <a href="/sitemap.xml">Sitemap XML para motores de pesquisa</a></span>
    </div>
  </footer>
  <script>
    (function(){
      var input=document.getElementById("site-search");
      var cards=Array.prototype.slice.call(document.querySelectorAll(".link-card"));
      var sections=Array.prototype.slice.call(document.querySelectorAll(".section"));
      var empty=document.getElementById("empty-state");
      input.addEventListener("input",function(){
        var term=input.value.trim().toLocaleLowerCase("pt");
        var visible=0;
        sections.forEach(function(section){
          var sectionVisible=0;
          section.querySelectorAll(".link-card").forEach(function(card){
            var match=!term||card.textContent.toLocaleLowerCase("pt").indexOf(term)!==-1;
            card.hidden=!match;
            if(match){sectionVisible++;visible++;}
          });
          section.hidden=sectionVisible===0;
        });
        empty.style.display=visible===0?"block":"none";
      });
    })();
  </script>
</body>
</html>`;
}

export function registerSitemapRoute(app: Express) {
  app.get("/sitemap", (_req, res) => res.redirect(301, "/mapa-do-site"));\n\n  app.get("/mapa-do-site", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const [activeProducts, activeCategories, publishedPosts] = await Promise.all([
        db.select().from(products).where(eq(products.isActive, 1)),
        db.select().from(categories).where(eq(categories.isActive, 1)),
        db.select().from(blogPosts).where(eq(blogPosts.isPublished, 1)).orderBy(desc(blogPosts.createdAt)),
      ]);

      const groups = [
        {
          title: "Páginas principais",
          description: "Acesso rápido às áreas essenciais da loja.",
          entries: [
            { url: DOMAIN + "/", title: "Página inicial", description: "Descubra as novidades da MD Recargas." },
            { url: DOMAIN + "/produtos", title: "Todos os produtos", description: "Explore o catálogo completo." },
            { url: DOMAIN + "/blog", title: "Blog", description: "Notícias, novidades e dicas." },
            { url: DOMAIN + "/acompanhar-pedido", title: "Acompanhar pedido", description: "Consulte o estado da sua encomenda." },
            { url: DOMAIN + "/contato", title: "Contacto", description: "Entre em contacto connosco." },
            { url: DOMAIN + "/sobre", title: "Sobre a MD Recargas", description: "Conheça a nossa loja." },
          ],
        },
        {
          title: "Categorias",
          description: "Encontre produtos por jogo, plataforma ou tipo de serviço.",
          entries: activeCategories.map((cat) => ({
            url: DOMAIN + "/produtos?categoria=" + encodeURIComponent(cat.slug),
            title: cat.name,
            description: "Ver produtos desta categoria.",
          })),
        },
        {
          title: "Produtos",
          description: "Aceda diretamente às páginas dos produtos disponíveis.",
          entries: activeProducts.map((prod) => ({
            url: DOMAIN + "/produto/" + encodeURIComponent(prod.slug),
            title: prod.name,
            description: "Ver detalhes e opções de compra.",
          })),
        },
        {
          title: "Blog e novidades",
          description: "Artigos, guias e conteúdos publicados pela MD Recargas.",
          entries: publishedPosts.map((post) => ({
            url: DOMAIN + "/blog/" + encodeURIComponent(post.slug),
            title: post.title,
            description: "Ler artigo no blog.",
          })),
        },
        {
          title: "Informação e apoio",
          description: "Consulte informações importantes e obtenha assistência.",
          entries: [
            { url: DOMAIN + "/privacidade", title: "Política de privacidade", description: "Como tratamos os seus dados." },
            { url: DOMAIN + "/termos", title: "Termos e condições", description: "Regras de utilização da loja." },
            { url: DOMAIN + "/suporte", title: "Suporte", description: "Obtenha ajuda com a sua compra." },
          ],
        },
      ];

      const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
      res.setHeader("Content-Type", "text/html; charset=UTF-8");
      res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
      res.send(renderSitemapPage(groups, total));
    } catch (error) {
      console.error("HTML sitemap generation error:", error);
      res.status(500).send("Não foi possível carregar o mapa do site.");
    }
  });

  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const [activeProducts, activeCategories, publishedPosts] = await Promise.all([
        db.select().from(products).where(eq(products.isActive, 1)),
        db.select().from(categories).where(eq(categories.isActive, 1)),
        db.select().from(blogPosts).where(eq(blogPosts.isPublished, 1)).orderBy(desc(blogPosts.createdAt)),
      ]);

      const today = new Date().toISOString().split("T")[0];
      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;

      const mainPages = [
        { path: "/", priority: "1.0", freq: "daily" },
        { path: "/mapa-do-site", priority: "0.5", freq: "weekly" },
        { path: "/produtos", priority: "0.9", freq: "daily" },
        { path: "/blog", priority: "0.8", freq: "daily" },
        { path: "/acompanhar-pedido", priority: "0.7", freq: "weekly" },
        { path: "/contato", priority: "0.6", freq: "monthly" },
        { path: "/sobre", priority: "0.6", freq: "monthly" },
      ];

      for (const page of mainPages) {
        xml += `
  <url>
    <loc>${DOMAIN}${page.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.freq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
      }

      for (const cat of activeCategories) {
        xml += `
  <url>
    <loc>${DOMAIN}/produtos?categoria=${encodeURIComponent(cat.slug)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
      }

      for (const prod of activeProducts) {
        xml += `
  <url>
    <loc>${DOMAIN}/produto/${encodeURIComponent(prod.slug)}</loc>
    <lastmod>${prod.updatedAt ? new Date(prod.updatedAt).toISOString().split("T")[0] : today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>`;

        if (prod.imageUrl) {
          xml += `
    <image:image>
      <image:loc>${escapeXml(prod.imageUrl)}</image:loc>
      <image:title>${escapeXml(prod.name)}</image:title>
    </image:image>`;
        }
        xml += `
  </url>`;
      }

      for (const post of publishedPosts) {
        xml += `
  <url>
    <loc>${DOMAIN}/blog/${encodeURIComponent(post.slug)}</loc>
    <lastmod>${post.updatedAt ? new Date(post.updatedAt).toISOString().split("T")[0] : today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>`;

        if (post.imageUrl) {
          xml += `
    <image:image>
      <image:loc>${escapeXml(post.imageUrl)}</image:loc>
      <image:title>${escapeXml(post.title)}</image:title>
    </image:image>`;
        }
        xml += `
  </url>`;
      }

      const legalPages = [
        { path: "/privacidade", priority: "0.4", freq: "yearly" },
        { path: "/termos", priority: "0.4", freq: "yearly" },
        { path: "/suporte", priority: "0.5", freq: "monthly" },
      ];

      for (const page of legalPages) {
        xml += `
  <url>
    <loc>${DOMAIN}${page.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.freq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
      }

      xml += `
</urlset>`;

      res.setHeader("Content-Type", "application/xml; charset=UTF-8");
      res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
      res.send(xml);
    } catch (error) {
      console.error("Sitemap generation error:", error);
      res.status(500).send("Error generating sitemap");
    }
  });
}
