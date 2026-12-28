import { describe, expect, it } from "vitest";
import {
  buildOrderTrackingUrl, createLegacyOrderTrackingToken, generateShortOrderTrackingCode,
  hashOrderTrackingCode, isShortOrderTrackingToken, verifyOrderTrackingToken,
} from "./orderTracking";

const secret = "unit-test-order-tracking-secret-with-more-than-32-characters";

describe("orderTracking", () => {
  it("generates a short, URL-safe code with seven characters", () => {
    const code = generateShortOrderTrackingCode();
    expect(code).toMatch(/^(?!MD)[A-Za-z0-9]{7}$/i);
    expect(code).toHaveLength(7);
    expect(code.slice(0, 2).toUpperCase()).not.toBe("MD");
    expect(isShortOrderTrackingToken(code)).toBe(true);
    expect(isShortOrderTrackingToken("MD96301")).toBe(false);
  });

  it("stores only a SHA-256 digest for a tracking code", () => {
    const digest = hashOrderTrackingCode("TAbC123", secret);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).not.toContain("TAbC123");
    expect(digest).not.toBe(hashOrderTrackingCode("TAbC123", "different-test-secret"));
  });

  it("builds a clean URL without order numbers or query parameters", () => {
    const url = new URL(buildOrderTrackingUrl("TAbC123"));
    expect(url.pathname).toBe("/pedido/TAbC123");
    expect(url.search).toBe("");
    expect(url.href).not.toContain("MD-ORDER-42");
    expect(url.href).not.toContain("trackingToken");
    expect(url.href).not.toContain("customerPhone");
  });

  it("continues to accept previously issued signed links", async () => {
    const token = createLegacyOrderTrackingToken(42, "MD-ORDER-42", secret);
    expect(token).toBeTruthy();
    await expect(verifyOrderTrackingToken(token ?? undefined, 42, "MD-ORDER-42", secret)).resolves.toBe(true);
    await expect(verifyOrderTrackingToken(token ?? undefined, 43, "MD-ORDER-42", secret)).resolves.toBe(false);
    await expect(verifyOrderTrackingToken(token ?? undefined, 42, "MD-ORDER-43", secret)).resolves.toBe(false);
  });

  it("rejects expired legacy links and signatures from another secret", async () => {
    const expired = createLegacyOrderTrackingToken(42, "MD-ORDER-42", secret, -1);
    const valid = createLegacyOrderTrackingToken(42, "MD-ORDER-42", secret);
    await expect(verifyOrderTrackingToken(expired ?? undefined, 42, "MD-ORDER-42", secret)).resolves.toBe(false);
    await expect(verifyOrderTrackingToken(valid ?? undefined, 42, "MD-ORDER-42", "different-secret")).resolves.toBe(false);
  });
});
