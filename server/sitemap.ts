import { type Express } from "express";
import { getDb } from "./db";
import { products, categories, blogPosts } from "../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";

const DOMAIN = "https://recargas.morasio.shop";

export function registerSitemapRoute(app: Express) {
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      // 1. Fetch Data
      const [activeProducts, activeCategories, publishedPosts] = await Promise.all([
        db.select().from(products).where(eq(products.isActive, 1)),
        db.select().from(categories).where(eq(categories.isActive, 1)),
        db.select().from(blogPosts).where(eq(blogPosts.isPublished, 1)).orderBy(desc(blogPosts.createdAt))
      ]);

      // 2. Build XML
      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;

      const today = new Date().toISOString().split('T')[0];

      // 1️⃣ Homepage
      xml += `
  <url>
    <loc>${DOMAIN}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`;

      // 2️⃣ Main Pages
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

      // 3️⃣ Categories
      for (const cat of activeCategories) {
        xml += `
  <url>
    <loc>${DOMAIN}/produtos?categoria=${cat.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
      }

      // 4️⃣ Products
      for (const prod of activeProducts) {
        xml += `
  <url>
    <loc>${DOMAIN}/produto/${prod.slug}</loc>
    <lastmod>${prod.updatedAt ? new Date(prod.updatedAt).toISOString().split('T')[0] : today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>`;
        
        if (prod.imageUrl) {
          xml += `
    <image:image>
      <image:loc>${prod.imageUrl}</image:loc>
      <image:title>${prod.name.replace(/&/g, '&amp;')}</image:title>
    </image:image>`;
        }
        xml += `
  </url>`;
      }

      // 5️⃣ Blog Posts
      for (const post of publishedPosts) {
        xml += `
  <url>
    <loc>${DOMAIN}/blog/${post.slug}</loc>
    <lastmod>${post.updatedAt ? new Date(post.updatedAt).toISOString().split('T')[0] : today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>`;
        
        if (post.imageUrl) {
          xml += `
    <image:image>
      <image:loc>${post.imageUrl}</image:loc>
      <image:title>${post.title.replace(/&/g, '&amp;')}</image:title>
    </image:image>`;
        }
        xml += `
  </url>`;
      }

      // 6️⃣ Institutional / Legal Pages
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

      res.header("Content-Type", "application/xml");
      res.send(xml);
    } catch (error) {
      console.error("Sitemap generation error:", error);
      res.status(500).send("Error generating sitemap");
    }
  });
}
