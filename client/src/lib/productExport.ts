export type ProductExportVariant = {
  id: number;
  productId: number;
  name: string;
  sku: string | null;
  price: number;
  originalPrice: number | null;
  description: string | null;
  isActive: number;
  sortOrder: number;
};

export type ProductExportRecord = {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  imageUrl: string | null;
  price: number;
  originalPrice: number | null;
  bonus: string | null;
  categoryType: string;
  productSubtype: string;
  requiresPlayerId: number;
  subCategory: string | null;
  shippingCost: number;
  additionalImages: string[] | null;
  videoUrl: string | null;
  isDynamic: number;
  isActive: number;
  isFeatured: number;
  salesCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  variants: ProductExportVariant[];
};

export type ProductExportFormat = "csv" | "tsv";

type ExportColumn = {
  header: string;
  value: (product: ProductExportRecord) => unknown;
};

const toKwanza = (minorUnits: number | null) =>
  minorUnits === null ? "" : (minorUnits / 100).toFixed(2);

const formatDate = (value: Date | string) =>
  value instanceof Date ? value.toISOString() : value;

const columns: ExportColumn[] = [
  { header: "ID", value: (product) => product.id },
  { header: "Nome", value: (product) => product.name },
  { header: "Slug", value: (product) => product.slug },
  { header: "Categoria", value: (product) => product.categoryName },
  { header: "ID da categoria", value: (product) => product.categoryId },
  { header: "Descrição", value: (product) => product.description },
  { header: "Descrição curta", value: (product) => product.shortDescription },
  { header: "Tipo de categoria", value: (product) => product.categoryType },
  { header: "Subtipo do produto", value: (product) => product.productSubtype },
  { header: "Preço (Kz)", value: (product) => toKwanza(product.price) },
  { header: "Preço original (Kz)", value: (product) => toKwanza(product.originalPrice) },
  { header: "Bónus", value: (product) => product.bonus },
  { header: "Custo de envio (Kz)", value: (product) => toKwanza(product.shippingCost) },
  { header: "Exige ID de jogador", value: (product) => product.requiresPlayerId === 1 ? "Sim" : "Não" },
  { header: "Produto dinâmico", value: (product) => product.isDynamic === 1 ? "Sim" : "Não" },
  { header: "Destaque", value: (product) => product.isFeatured === 1 ? "Sim" : "Não" },
  { header: "Estado", value: (product) => product.isActive === 1 ? "Activo" : "Inactivo" },
  { header: "Total de vendas", value: (product) => product.salesCount },
  { header: "Imagem principal (URL)", value: (product) => product.imageUrl },
  { header: "Imagens adicionais (JSON)", value: (product) => JSON.stringify(product.additionalImages ?? []) },
  { header: "Vídeo (URL)", value: (product) => product.videoUrl },
  {
    header: "Variantes (JSON)",
    value: (product) => JSON.stringify(
      product.variants.map((variant) => ({
        id: variant.id,
        nome: variant.name,
        sku: variant.sku,
        precoKz: toKwanza(variant.price),
        precoOriginalKz: toKwanza(variant.originalPrice),
        descricao: variant.description,
        activo: variant.isActive === 1,
        ordem: variant.sortOrder,
      })),
    ),
  },
  { header: "Criado em", value: (product) => formatDate(product.createdAt) },
  { header: "Actualizado em", value: (product) => formatDate(product.updatedAt) },
];

/**
 * Neutraliza conteúdo textual que poderia ser interpretado como fórmula
 * por folhas de cálculo, mantendo os valores numéricos como números.
 */
function protectSpreadsheetText(value: string): string {
  return /^[\\u0000-\\u0020]*[=+\\-@]/.test(value) ? `'${value}` : value;
}

function serializeCell(value: unknown, delimiter: string): string {
  let textValue = "";

  if (value instanceof Date) {
    textValue = value.toISOString();
  } else if (value === null || value === undefined) {
    textValue = "";
  } else if (typeof value === "object") {
    textValue = JSON.stringify(value);
  } else {
    textValue = String(value);
  }

  if (typeof value === "string") {
    textValue = protectSpreadsheetText(textValue);
  }

  if (
    textValue.includes(delimiter) ||
    textValue.includes('"') ||
    textValue.includes("\\n") ||
    textValue.includes("\\r")
  ) {
    return `"${textValue.replace(/"/g, '""')}"`;
  }

  return textValue;
}

/**
 * Produz linhas CSV ou TSV com separadores, aspas e quebras de linha
 * escapados segundo as regras dos formatos.
 */
export function serializeDelimitedRows(
  rows: readonly (readonly unknown[])[],
  format: ProductExportFormat,
): string {
  const delimiter = format === "csv" ? "," : "\\t";
  return rows
    .map((row) => row.map((value) => serializeCell(value, delimiter)).join(delimiter))
    .join("\\r\\n");
}

/** Constrói a exportação apenas com produtos activos. */
export function buildActiveProductsExport(
  products: readonly ProductExportRecord[],
  format: ProductExportFormat,
): string {
  const activeProducts = products.filter((product) => product.isActive === 1);
  const header = columns.map((column) => column.header);
  const rows = activeProducts.map((product) =>
    columns.map((column) => column.value(product)),
  );

  return serializeDelimitedRows([header, ...rows], format);
}
