export type ProductFeedVariant = {
  id: number;
  name: string;
  price: number;
  originalPrice?: number | null;
  description: string | null;
  isActive: number;
};

export type ProductFeedProduct = {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  imageUrl: string | null;
  price: number;
  originalPrice?: number | null;
  additionalImages?: unknown;
  isActive: number;
  isDynamic: number;
  variants: ProductFeedVariant[];
  brand?: string | null;
};

export type ProductFeedFormat = "jsonl.gz" | "csv.gz" | "tsv.gz";

export type ChatGptProductFeedItem = {
  item_id: string;
  title: string;
  description: string;
  url: string;
  brand: string;
  seller_name: string;
  image_url: string;
  availability: "in_stock" | "out_of_stock" | "pre_order" | "backorder" | "unknown";
  price: string;
  sale_price?: string;
  product_category?: string;
  target_countries: string[];
  store_country: string;
  group_id?: string;
  listing_has_variations?: boolean;
  variant_dict?: Record<string, string>;
  offer_id?: string;
  seller_url?: string;
  additional_image_urls?: string[];
  is_eligible_search?: boolean;
};

export type ProductFeedBuildResult = {
  records: ChatGptProductFeedItem[];
  errors: string[];
  skippedProducts: number;
};

const SELLER_NAME = "MD Recargas";
const STORE_COUNTRY = "AO";
const TARGET_COUNTRIES = ["AO"];

const CSV_COLUMNS: (keyof ChatGptProductFeedItem)[] = [
  "item_id",
  "group_id",
  "listing_has_variations",
  "variant_dict",
  "offer_id",
  "title",
  "description",
  "url",
  "brand",
  "seller_name",
  "seller_url",
  "image_url",
  "availability",
  "price",
  "sale_price",
  "product_category",
  "target_countries",
  "store_country",
  "is_eligible_search",
  "additional_image_urls",
];

function plainText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function absoluteHttpUrl(value: string | null | undefined, baseUrl: string): string | undefined {
  if (!value?.trim()) return undefined;

  try {
    const url = new URL(value.trim(), baseUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

/**
 * A coluna JSON additionalImages pode chegar já descodificada como array,
 * como texto JSON (legado) ou como uma única URL. Normaliza todos esses
 * formatos sem permitir que um valor inesperado interrompa a exportação.
 */
export function normalizeAdditionalImages(value: unknown, depth = 0): string[] {
  if (depth > 3 || value === null || value === undefined) return [];

  if (Array.isArray(value)) {
    return value.flatMap((entry) => {
      if (typeof entry !== "string") return [];
      const normalized = entry.trim();
      return normalized ? [normalized] : [];
    });
  }

  if (typeof value !== "string") return [];

  const text = value.trim();
  if (!text) return [];

  // Compatibilidade com strings JSON, incluindo arrays serializados duas vezes.
  if (text.startsWith("[") || text.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed !== value) return normalizeAdditionalImages(parsed, depth + 1);
    } catch {
      // JSON inválido: não o tratamos como URL nem falhamos a exportação.
      return [];
    }
  }

  // Compatibilidade com registos antigos que guardaram uma única URL em texto.
  return [text];
}

function moneyInAoa(minorUnits: number): string {
  return (minorUnits / 100).toFixed(2) + " AOA";
}

function getPriceFields(currentPrice: number, originalPrice?: number | null): { price: string; sale_price?: string } {
  if (typeof originalPrice === "number" && originalPrice > currentPrice && currentPrice > 0) {
    return { price: moneyInAoa(originalPrice), sale_price: moneyInAoa(currentPrice) };
  }
  return { price: moneyInAoa(currentPrice) };
}

function makeItemId(productId: number, variantId?: number): string {
  return variantId === undefined
    ? "mdrecargas-product-" + productId
    : "mdrecargas-product-" + productId + "-variant-" + variantId;
}

/**
 * Constrói registos no esquema estável de descoberta de produtos da OpenAI.
 * A categoria é usada como marca quando o registo ainda não tem uma marca
 * específica, por isso as categorias devem identificar correctamente a marca.
 */
export function buildChatGptProductRecords(
  products: readonly ProductFeedProduct[],
  baseUrl: string,
): ProductFeedBuildResult {
  const records: ChatGptProductFeedItem[] = [];
  const errors: string[] = [];
  let skippedProducts = 0;

  let normalizedBaseUrl: string;
  try {
    const parsedBaseUrl = new URL(baseUrl);
    if (parsedBaseUrl.protocol !== "https:" && parsedBaseUrl.protocol !== "http:") {
      throw new Error("URL base inválida.");
    }
    normalizedBaseUrl = parsedBaseUrl.origin;
  } catch {
    return {
      records: [],
      errors: ["Não foi possível determinar o endereço público da loja."],
      skippedProducts: 0,
    };
  }

  for (const product of products) {
    if (product.isActive !== 1) continue;

    const activeVariants = (product.variants ?? []).filter((variant) => variant.isActive === 1);
    const hasVariantRecords = (product.variants ?? []).length > 0;

    if ((product.isDynamic === 1 || hasVariantRecords) && activeVariants.length === 0) {
      errors.push(product.name + ": não tem variantes activas para exportar.");
      skippedProducts += 1;
      continue;
    }

    const productUrl = absoluteHttpUrl(
      "/produto/" + encodeURIComponent(product.slug),
      normalizedBaseUrl,
    );
    const imageUrl = absoluteHttpUrl(product.imageUrl, normalizedBaseUrl);
    const additionalImages = normalizeAdditionalImages(product.additionalImages)
      .map((url) => absoluteHttpUrl(url, normalizedBaseUrl))
      .filter((url): url is string => Boolean(url));

    const brand = (product.brand?.trim() || product.categoryName?.trim() || "").trim();
    const variantsToExport: Array<ProductFeedVariant | undefined> =
      activeVariants.length > 0 ? activeVariants : [undefined];

    for (const variant of variantsToExport) {
      const title = variant
        ? (product.name + " - " + variant.name).trim()
        : product.name.trim();
      const itemId = makeItemId(product.id, variant?.id);
      const priceMinorUnits = variant?.price ?? product.price;
      const originalPriceMinorUnits = variant ? variant.originalPrice : product.originalPrice;
      const description = plainText(
        variant?.description || product.description || product.shortDescription,
      ) || "Produto " + product.name + " disponibilizado pela loja " + SELLER_NAME + ". Consulte a página do produto para conhecer os detalhes e as condições de compra.";
      const rowLabel = variant ? product.name + " / " + variant.name : product.name;

      const rowErrors: string[] = [];
      if (!title) rowErrors.push("título vazio");
      if (title.length > 150) rowErrors.push("título superior a 150 caracteres");
      if (!description) rowErrors.push("descrição vazia");
      if (description.length > 5000) rowErrors.push("descrição superior a 5.000 caracteres");
      if (!productUrl) rowErrors.push("URL do produto inválida");
      if (!brand) rowErrors.push("marca em falta (preenche a categoria com a marca real)");
      if (!imageUrl) rowErrors.push("imagem principal em falta ou URL inválida");
      if (!Number.isFinite(priceMinorUnits) || priceMinorUnits <= 0) {
        rowErrors.push("preço deve ser superior a zero");
      }

      if (rowErrors.length > 0) {
        errors.push(rowLabel + ": " + rowErrors.join(", ") + ".");
        continue;
      }

      const record: ChatGptProductFeedItem = {
        item_id: itemId,
        title,
        description,
        url: productUrl!,
        brand,
        seller_name: SELLER_NAME,
        offer_id: "mdrecargas-offer-" + itemId,
        image_url: imageUrl!,
        availability: "unknown",
        ...getPriceFields(priceMinorUnits, originalPriceMinorUnits),
        product_category: product.categoryName,
        target_countries: TARGET_COUNTRIES,
        store_country: STORE_COUNTRY,
        seller_url: normalizedBaseUrl,
        is_eligible_search: true,
      };

      if (variant) {
        record.group_id = makeItemId(product.id);
        record.listing_has_variations = true;
        record.variant_dict = { variant: variant.name };
      }

      if (additionalImages.length > 0) {
        record.additional_image_urls = additionalImages;
      }

      records.push(record);
    }
  }

  return { records, errors, skippedProducts };
}

function serializeCell(value: unknown, delimiter: string): string {
  let textValue = "";

  if (value === null || value === undefined) {
    textValue = "";
  } else if (typeof value === "object") {
    textValue = JSON.stringify(value);
  } else if (typeof value === "boolean") {
    textValue = value ? "true" : "false";
  } else {
    textValue = String(value);
  }

  // Prevent spreadsheet formula execution without changing numeric values.
  if (
    typeof value === "string" &&
    /^[\u0000-\u0020]*[=+\-@]/.test(textValue)
  ) {
    textValue = "'" + textValue;
  }

  if (
    textValue.includes(delimiter) ||
    textValue.includes('"') ||
    textValue.includes("\n") ||
    textValue.includes("\r")
  ) {
    return '"' + textValue.replace(/"/g, '""') + '"';
  }

  return textValue;
}

export function serializeChatGptProductFeed(
  records: readonly ChatGptProductFeedItem[],
  format: Exclude<ProductFeedFormat, "jsonl.gz">,
): string {
  const delimiter = format === "csv.gz" ? "," : "\t";
  const header = CSV_COLUMNS.map((column) => column).join(delimiter);
  const rows = records.map((record) =>
    CSV_COLUMNS.map((column) => serializeCell(record[column], delimiter)).join(delimiter),
  );

  return [header, ...rows].join("\r\n") + "\r\n";
}

/** Um objecto JSON completo por linha, como exigido pelo formato JSONL. */
export function serializeChatGptProductJsonl(
  records: readonly ChatGptProductFeedItem[],
): string {
  return records.map((record) => JSON.stringify(record)).join("\n") + "\n";
}

export function getProductFeedText(
  records: readonly ChatGptProductFeedItem[],
  format: ProductFeedFormat,
): string {
  return format === "jsonl.gz"
    ? serializeChatGptProductJsonl(records)
    : serializeChatGptProductFeed(records, format);
}
