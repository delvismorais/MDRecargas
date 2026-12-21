import { describe, expect, it } from "vitest";
import {
  buildChatGptProductRecords,
  getProductFeedText,
  normalizeAdditionalImages,
  serializeChatGptProductFeed,
  serializeChatGptProductJsonl,
  type ProductFeedProduct,
} from "./productExport";

const product: ProductFeedProduct = {
  id: 20,
  categoryId: 4,
  categoryName: "Free Fire",
  name: "Diamantes Free Fire",
  slug: "diamantes-free-fire",
  description: "Recarga de diamantes para Free Fire.",
  shortDescription: "Diamantes para a tua conta.",
  imageUrl: "/uploads/free-fire.png",
  price: 150000,
  originalPrice: 200000,
  additionalImages: ["/uploads/free-fire-2.png"],
  isActive: 1,
  isDynamic: 1,
  variants: [
    { id: 101, name: "100 Diamantes", price: 50000, originalPrice: 60000, description: null, isActive: 1 },
    { id: 102, name: "310 Diamantes", price: 120000, description: null, isActive: 1 },
    { id: 103, name: "Variante desactivada", price: 0, description: null, isActive: 0 },
  ],
};

describe("ChatGPT product feed", () => {
  it("includes every required field with the exact schema header names", () => {
    const result = buildChatGptProductRecords([product], "https://recargas.morasio.online");
    expect(result.errors).toEqual([]);
    expect(result.records).toHaveLength(2);

    const record = result.records[0];
    expect(record).toMatchObject({
      item_id: "mdrecargas-product-20-variant-101",
      title: "Diamantes Free Fire - 100 Diamantes",
      description: "Recarga de diamantes para Free Fire.",
      url: "https://recargas.morasio.online/produto/diamantes-free-fire",
      brand: "Free Fire",
      seller_name: "MD Recargas",
      image_url: "https://recargas.morasio.online/uploads/free-fire.png",
      availability: "unknown",
      price: "600.00 AOA",
      sale_price: "500.00 AOA",
      product_category: "Free Fire",
      offer_id: "mdrecargas-offer-mdrecargas-product-20-variant-101",
      target_countries: ["AO"],
      store_country: "AO",
      group_id: "mdrecargas-product-20",
      listing_has_variations: true,
      variant_dict: { variant: "100 Diamantes" },
    });
  });

  it("writes one complete JSON object per line", () => {
    const result = buildChatGptProductRecords([product], "https://recargas.morasio.online");
    const text = serializeChatGptProductJsonl(result.records);
    const lines = text.trim().split("\n");

    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]).title).toBe("Diamantes Free Fire - 100 Diamantes");
    expect(JSON.parse(lines[1]).price).toBe("1200.00 AOA");
    expect(JSON.parse(lines[0]).sale_price).toBe("500.00 AOA");
    expect(JSON.parse(lines[1]).sale_price).toBeUndefined();
  });

  it("uses the OpenAI field names in CSV/TSV headers and quotes CSV cells", () => {
    const result = buildChatGptProductRecords([{
      ...product,
      isDynamic: 0,
      variants: [],
      name: "Pacote, especial",
    }], "https://recargas.morasio.online");
    const csv = serializeChatGptProductFeed(result.records, "csv.gz");
    const tsv = serializeChatGptProductFeed(result.records, "tsv.gz");

    expect(csv.split("\r\n")[0]).toContain("title");
    expect(csv.split("\r\n")[0]).toContain("item_id");
    expect(csv).toContain('"Pacote, especial"');
    expect(tsv.split("\r\n")[0]).toContain("\t");
  });

  it("rejects active products missing a valid main image or positive price", () => {
    const result = buildChatGptProductRecords([{
      ...product,
      isDynamic: 0,
      variants: [],
      imageUrl: null,
      price: 0,
    }], "https://recargas.morasio.online");

    expect(result.records).toHaveLength(0);
    expect(result.errors.join(" ")).toContain("imagem principal em falta");
    expect(result.errors.join(" ")).toContain("preço deve ser superior a zero");
  });

  it("does not export inactive products or disabled variants", () => {
    const result = buildChatGptProductRecords([
      { ...product, isActive: 0 },
    ], "https://recargas.morasio.online");

    expect(result.records).toHaveLength(0);
    expect(result.errors).toEqual([]);
  });

  it("provides the selected compressed-feed text format", () => {
    const result = buildChatGptProductRecords([product], "https://recargas.morasio.online");
    expect(getProductFeedText(result.records, "jsonl.gz")).toContain('"title"');
  });

  it("normalizes additional images stored as arrays, JSON strings or a single URL", () => {
    expect(normalizeAdditionalImages([" /one.png ", "/two.png"])).toEqual([
      "/one.png",
      "/two.png",
    ]);
    expect(normalizeAdditionalImages('["/one.png", "/two.png"]')).toEqual([
      "/one.png",
      "/two.png",
    ]);
    expect(normalizeAdditionalImages('"/one.png"')).toEqual(["/one.png"]);
    expect(normalizeAdditionalImages("/one.png")).toEqual(["/one.png"]);
  });

  it("ignores malformed additional image values without breaking the feed", () => {
    expect(normalizeAdditionalImages({ url: "/one.png" })).toEqual([]);
    expect(normalizeAdditionalImages("[invalid-json")).toEqual([]);

    const result = buildChatGptProductRecords([{
      ...product,
      isDynamic: 0,
      variants: [],
      additionalImages: "[invalid-json",
    }], "https://recargas.morasio.online");

    expect(result.errors).toEqual([]);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].additional_image_urls).toBeUndefined();
  });
});
