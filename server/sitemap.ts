import { type Express } from "express";
import { getDb } from "./db";
import { products, categories, blogPosts } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";

const DOMAIN = "https://recargas.morasio.online";

// Escapar caracteres inválidos no XML
function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function registerSitemapRoute(app: Express) {
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      // Buscar dados
      const [activeProducts, activeCategories, publishedPosts] =
        await Promise.all([
          db.select().from(products).where(eq(products.isActive, 1)),
          db.select().from(categories).where(eq(categories.isActive, 1)),
          db
            .select()
            .from(blogPosts)
            .where(eq(blogPosts.isPublished, 1))
            .orderBy(desc(blogPosts.createdAt)),
        ]);

      const today = new Date().toISOString().split("T")[0];

      // XML inicial com XSL
      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;

      // Homepage
      xml += `
  <url>
    <loc>${DOMAIN}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`;

      // Páginas principais
      const mainPages = [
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

      // Categorias
      for (const cat of activeCategories) {
        xml += `
  <url>
    <loc>${DOMAIN}/produtos?categoria=${escapeXml(cat.slug)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
      }

      // Produtos
      for (const prod of activeProducts) {
        xml += `
  <url>
    <loc>${DOMAIN}/produto/${escapeXml(prod.slug)}</loc>
    <lastmod>${
      prod.updatedAt
        ? new Date(prod.updatedAt).toISOString().split("T")[0]
        : today
    }</lastmod>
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

      // Posts do blog
      for (const post of publishedPosts) {
        xml += `
  <url>
    <loc>${DOMAIN}/blog/${escapeXml(post.slug)}</loc>
    <lastmod>${
      post.updatedAt
        ? new Date(post.updatedAt).toISOString().split("T")[0]
        : today
    }</lastmod>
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

      // Páginas legais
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

      res.header("Content-Type", "application/xml; charset=UTF-8");
      res.send(xml);
    } catch (error) {
      console.error("Sitemap generation error:", error);
      res.status(500).send("Error generating sitemap");
    }
  });
}
