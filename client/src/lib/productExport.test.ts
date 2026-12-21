import { describe, expect, it } from "vitest";
import {
  buildActiveProductsExport,
  serializeDelimitedRows,
  type ProductExportRecord,
} from "./productExport";

const activeProduct: ProductExportRecord = {
  id: 10,
  categoryId: 2,
  categoryName: "Jogos",
  name: "Pacote, especial",
  slug: "pacote-especial",
  description: 'Oferta "limitada"\\ncom bónus',
  shortDescription: null,
  imageUrl: "https://example.com/image.png",
  price: 150000,
  originalPrice: 180000,
  bonus: "50 pontos",
  categoryType: "digital",
  productSubtype: "digital_game",
  requiresPlayerId: 1,
  subCategory: null,
  shippingCost: 0,
  additionalImages: ["https://example.com/1.png"],
  videoUrl: null,
  isDynamic: 1,
  isActive: 1,
  isFeatured: 0,
  salesCount: 4,
  createdAt: new Date("2026-01-01T10:00:00.000Z"),
  updatedAt: new Date("2026-01-02T10:00:00.000Z"),
  variants: [
    {
      id: 21,
      productId: 10,
      name: "100 Diamantes",
      sku: "FF-100",
      price: 50000,
      originalPrice: null,
      description: null,
      isActive: 1,
      sortOrder: 0,
    },
  ],
};

describe("product export", () => {
  it("escapes CSV delimiters, quotes and line breaks", () => {
    const output = serializeDelimitedRows(
      [["Nome", "Descrição"], ["Pacote, especial", 'Oferta "limitada"\\nlinha 2']],
      "csv",
    );

    expect(output).toBe(
      'Nome,Descrição\\r\\n"Pacote, especial","Oferta ""limitada""\\nlinha 2"',
    );
  });

  it("uses tab as the TSV delimiter and protects formula-like text", () => {
    const output = serializeDelimitedRows(
      [["Nome", "Slug"], ["=HYPERLINK(\"https://example.com\")", "produto"]],
      "tsv",
    );

    expect(output).toContain("'=HYPERLINK");
    expect(output).toContain("\\t");
  });

  it("exports active products, prices in Kz and their variants", () => {
    const inactiveProduct = { ...activeProduct, id: 11, isActive: 0, name: "Inactivo" };
    const output = buildActiveProductsExport([activeProduct, inactiveProduct], "csv");

    expect(output).toContain("Pacote, especial");
    expect(output).toContain("1500.00");
    expect(output).toContain("100 Diamantes");
    expect(output).not.toContain("Inactivo");
  });
});
