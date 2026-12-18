import { getDb } from "./db";
import { blogPosts, products, categories } from "../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";

interface SEOMetadata {
  title: string;
  description: string;
  image: string;
  url: string;
  type: string;
}

const DEFAULT_METADATA: SEOMetadata = {
  title: "Morásio Digital | Recarga de Jogos em Angola",
  description: "Recarga de diamantes para Free Fire, Delta Force, Black Clover e muito mais. Entrega instantânea, segura e com melhor preço em Angola.",
  image: "https://recargas.morasio.online/logo.png",
  url: "https://recargas.morasio.online",
  type: "website"
};

export async function getMetadataForUrl(urlPath: string): Promise<SEOMetadata> {
  const db = await getDb();
  if (!db) return DEFAULT_METADATA;

  try {
    // 1. Blog Post: /blog/:slug
    const blogMatch = urlPath.match(/^\/blog\/([^/?#]+)/);
    if (blogMatch) {
      const slug = blogMatch[1];
      const post = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1);
      if (post.length > 0) {
        return {
          title: `${post[0].title} | Blog Morásio Digital`,
          description: post[0].excerpt || post[0].content.substring(0, 160).replace(/[#*`]/g, '') + "...",
          image: post[0].imageUrl || DEFAULT_METADATA.image,
          url: `https://recargas.morasio.online${urlPath}`,
          type: "article"
        };
      }
    }

    // 2. Product: /produto/:slug
    const productMatch = urlPath.match(/^\/produto\/([^/?#]+)/);
    if (productMatch) {
      const slug = productMatch[1];
      const product = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
      if (product.length > 0) {
        return {
          title: `${product[0].name} | Morásio Digital`,
          description: product[0].shortDescription || product[0].description.substring(0, 160) + "...",
          image: product[0].imageUrl || DEFAULT_METADATA.image,
          url: `https://recargas.morasio.online${urlPath}`,
          type: "product"
        };
      }
    }

    // 3. Creator: /creator/:name
    const creatorMatch = urlPath.match(/^\/creator\/([^/?#]+)/);
    if (creatorMatch) {
      const rawName = creatorMatch[1];
      const decodedName = decodeURIComponent(rawName);
      // Buscar posts deste autor para pegar o avatar e contar posts
      const posts = await db.select()
        .from(blogPosts)
        .where(and(eq(blogPosts.author, decodedName), eq(blogPosts.isPublished, 1)))
        .orderBy(desc(blogPosts.createdAt));
      
      if (posts.length > 0) {
        const avatarUrl = posts[0].authorAvatarUrl;
        return {
          title: `${decodedName} | Criador no Blog Morásio Digital`,
          description: `Veja todos os posts de ${decodedName} no Blog Morásio Digital. ${posts.length} artigos publicados sobre jogos e tecnologia.`,
          image: avatarUrl || DEFAULT_METADATA.image,
          url: `https://recargas.morasio.online${urlPath}`,
          type: "profile"
        };
      }
    }

    // 4. Category: /categoria/:slug (ou /produtos?categoria=slug)
    const categoryMatch = urlPath.match(/^\/categoria\/([^/?#]+)/);
    if (categoryMatch) {
      const slug = categoryMatch[1];
      const cat = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
      if (cat.length > 0) {
        return {
          title: `Recargas ${cat[0].name} | Morásio Digital`,
          description: cat[0].description || `As melhores ofertas de recargas para ${cat[0].name} em Angola.`,
          image: cat[0].imageUrl || DEFAULT_METADATA.image,
          url: `https://recargas.morasio.online${urlPath}`,
          type: "website"
        };
      }
    }

  } catch (error) {
    console.error("Error fetching SEO metadata:", error);
  }

  return DEFAULT_METADATA;
}

export function injectMetadata(template: string, metadata: SEOMetadata): string {
  return template
    // Title
    .replace(/<title>.*?<\/title>/, `<title>${metadata.title}</title>`)
    // Description
    .replace(/<meta name="description" content=".*?"\s*\/?>/, `<meta name="description" content="${metadata.description}" />`)
    // Canonical
    .replace(/<link rel="canonical" href=".*?"\s*\/?>/, `<link rel="canonical" href="${metadata.url}" />`)
    // Open Graph
    .replace(/<meta property="og:title" content=".*?"\s*\/?>/g, `<meta property="og:title" content="${metadata.title}" />`)
    .replace(/<meta property="og:description" content=".*?"\s*\/?>/g, `<meta property="og:description" content="${metadata.description}" />`)
    .replace(/<meta property="og:image" content=".*?"\s*\/?>/g, `<meta property="og:image" content="${metadata.image}" />`)
    .replace(/<meta property="og:url" content=".*?"\s*\/?>/g, `<meta property="og:url" content="${metadata.url}" />`)
    .replace(/<meta property="og:type" content=".*?"\s*\/?>/g, `<meta property="og:type" content="${metadata.type}" />`)
    // Twitter
    .replace(/<meta name="twitter:title" content=".*?"\s*\/?>/g, `<meta name="twitter:title" content="${metadata.title}" />`)
    .replace(/<meta name="twitter:description" content=".*?"\s*\/?>/g, `<meta name="twitter:description" content="${metadata.description}" />`)
    .replace(/<meta name="twitter:image" content=".*?"\s*\/?>/g, `<meta name="twitter:image" content="${metadata.image}" />`);
}
