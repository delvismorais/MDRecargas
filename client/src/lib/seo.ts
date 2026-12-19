/**
 * SEO Utilities for Morásio Digital
 * Provides functions to manage meta tags, Open Graph, and structured data
 */

export interface SEOConfig {
  title: string;
  description: string;
  image?: string;
  url?: string;
  type?: string;
  keywords?: string[];
  noindex?: boolean;
}

/**
 * Gera HTML com meta tags dinâmicas para SEO, Open Graph e Twitter Cards.
 * @param {Object} params
 * @param {string} params.title - Título da página
 * @param {string} params.description - Descrição da página
 * @param {string} params.image - URL da imagem (absoluta, preferencialmente Cloudinary)
 * @param {string} params.url - URL completa da página
 * @param {string} [params.type='website'] - Tipo para Open Graph ('website' ou 'article')
 * @returns {string} HTML com meta tags
 */
export function generateSEOHTML({ 
  title, 
  description, 
  image, 
  url, 
  type = 'website',
  keywords = [],
  noindex = false,
}: SEOConfig): string {
  // Sanitizar valores para evitar XSS
  const sanitize = (str: string) => {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  };

  const sanitizedTitle = sanitize(title);
  const sanitizedDescription = sanitize(description);
  const sanitizedImage = sanitize(image || '');
  const sanitizedUrl = sanitize(url || '');
  const sanitizedKeywords = sanitize(keywords.join(', '));

  return `
    <title>${sanitizedTitle}</title>
    <meta name="description" content="${sanitizedDescription}">
    <meta name="keywords" content="${sanitizedKeywords}">
    ${noindex ? '<meta name="robots" content="noindex,nofollow">' : ""}
    <link rel="canonical" href="${sanitizedUrl}">

    <!-- Open Graph -->
    <meta property="og:title" content="${sanitizedTitle}">
    <meta property="og:description" content="${sanitizedDescription}">
    <meta property="og:image" content="${sanitizedImage}">
    <meta property="og:url" content="${sanitizedUrl}">
    <meta property="og:type" content="${type}">
    <meta property="og:site_name" content="Morásio Digital">

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${sanitizedTitle}">
    <meta name="twitter:description" content="${sanitizedDescription}">
    <meta name="twitter:image" content="${sanitizedImage}">
  `;
}

/**
 * Set meta tags for a page
 */
export function setSEOTags(config: SEOConfig) {
  // Title
  document.title = config.title;
  
  // Meta Description
  let descriptionMeta = document.querySelector('meta[name="description"]');
  if (!descriptionMeta) {
    descriptionMeta = document.createElement('meta');
    descriptionMeta.setAttribute('name', 'description');
    document.head.appendChild(descriptionMeta);
  }
  descriptionMeta.setAttribute('content', config.description);

  // Keywords
  if (config.keywords && config.keywords.length > 0) {
    let keywordsMeta = document.querySelector('meta[name="keywords"]');
    if (!keywordsMeta) {
      keywordsMeta = document.createElement('meta');
      keywordsMeta.setAttribute('name', 'keywords');
      document.head.appendChild(keywordsMeta);
    }
    keywordsMeta.setAttribute('content', config.keywords.join(', '));
  }

  // Canonical URL
  if (config.url) {
    let canonicalMeta = document.querySelector('link[rel="canonical"]');
    if (!canonicalMeta) {
      canonicalMeta = document.createElement('link');
      canonicalMeta.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalMeta);
    }
    canonicalMeta.setAttribute('href', config.url);
  }

  // Controla a indexação das páginas privadas/de acompanhamento.
  let robotsMeta = document.querySelector('meta[name="robots"]');
  if (config.noindex) {
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute("content", "noindex,nofollow");
  } else if (robotsMeta) {
    robotsMeta.remove();
  }

  // Open Graph
  setOpenGraphTags(config);
  
  // Twitter Card
  setTwitterCardTags(config);
}

/**
 * Set Open Graph meta tags for social sharing
 */
function setOpenGraphTags(config: SEOConfig) {
  const ogTags = [
    { property: 'og:title', content: config.title },
    { property: 'og:description', content: config.description },
    { property: 'og:type', content: config.type || 'website' },
    { property: 'og:url', content: config.url || window.location.href },
    { property: 'og:site_name', content: 'Morásio Digital' },
  ];

  if (config.image) {
    ogTags.push({ property: 'og:image', content: config.image });
  }

  ogTags.forEach(tag => {
    let meta = document.querySelector(`meta[property="${tag.property}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('property', tag.property);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', tag.content);
  });
}

/**
 * Set Twitter Card meta tags
 */
function setTwitterCardTags(config: SEOConfig) {
  const twitterTags = [
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: config.title },
    { name: 'twitter:description', content: config.description },
  ];

  if (config.image) {
    twitterTags.push({ name: 'twitter:image', content: config.image });
  }

  twitterTags.forEach(tag => {
    let meta = document.querySelector(`meta[name="${tag.name}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', tag.name);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', tag.content);
  });
}

/**
 * Add structured data (JSON-LD) for better SEO
 */
export function addStructuredData(data: Record<string, any>) {
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

/**
 * Create organization structured data
 */
export function createOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Morásio Digital',
    url: 'https://recargas.morasio.online',
    description: 'Recarga de diamantes para Free Fire e outros jogos',
    logo: 'https://recargas.morasio.online/logo.png',
    sameAs: [
      'https://www.facebook.com/morasiodigital',
      'https://www.instagram.com/morasiodigital',
      'https://www.youtube.com/@morasiodigital',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      telephone: '+244 973929712',
      email: 'recargas@morasio.online',
    },
  };
}

/**
 * Create product schema for game products
 */
export function createProductSchema(product: {
  name: string;
  description: string;
  price?: number;
  image?: string;
  rating?: number;
  reviews?: number;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image || 'https://recargas.morasio.online/logo.png',
    ...(typeof product.price === 'number' && product.price > 0 && {
      offers: {
        '@type': 'Offer',
        price: (product.price / 100).toFixed(2),
        priceCurrency: 'AOA',
        availability: 'https://schema.org/InStock',
      },
    }),
    ...(product.rating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviews || 0,
      },
    }),
  };
}

/**
 * Create blog post schema
 */
export function createBlogPostSchema(post: {
  title: string;
  description: string;
  image?: string;
  author: string;
  publishedDate: string;
  modifiedDate?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    image: post.image,
    author: {
      '@type': 'Person',
      name: post.author,
    },
    datePublished: post.publishedDate,
    dateModified: post.modifiedDate || post.publishedDate,
  };
}

/**
 * Default SEO configuration for Morásio Digital
 */
export const DEFAULT_SEO_CONFIG: SEOConfig = {
  title: 'Morásio Digital | Recarga Jogo Angola',
  description: 'Recarga de diamantes para Free Fire e outros jogos em Angola. Rápido, seguro e com melhor preço. Compre agora!',
  image: 'https://recargas.morasio.online/logo.png',
  keywords: [
    'recarga free fire',
    'diamantes free fire',
    'recarga jogo',
    'free fire angola',
    'comprar diamantes',
    'recarga online',
  ],
};
