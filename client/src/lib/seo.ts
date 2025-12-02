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
    url: 'https://morasiodigital.com',
    description: 'Recarga de diamantes para Free Fire e outros jogos',
    logo: 'https://morasiodigital.com/logo.png',
    sameAs: [
      'https://www.facebook.com/morasiodigital',
      'https://www.instagram.com/morasiodigital',
      'https://www.youtube.com/@morasiodigital',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      telephone: '+244 973929712',
      email: 'morasiodigital@gmail.com',
    },
  };
}

/**
 * Create product schema for game products
 */
export function createProductSchema(product: {
  name: string;
  description: string;
  price: number;
  image?: string;
  rating?: number;
  reviews?: number;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image || 'https://morasiodigital.com/default-product.png',
    offers: {
      '@type': 'Offer',
      price: (product.price / 100).toFixed(2),
      priceCurrency: 'AOA',
      availability: 'https://schema.org/InStock',
    },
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
  image: 'https://morasiodigital.com/og-image.png',
  keywords: [
    'recarga free fire',
    'diamantes free fire',
    'recarga jogo',
    'free fire angola',
    'comprar diamantes',
    'recarga online',
  ],
};
