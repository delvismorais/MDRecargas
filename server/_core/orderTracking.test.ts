import { describe, expect, it } from "vitest";
import {
  buildOrderTrackingUrl,
  createOrderTrackingToken,
  verifyOrderTrackingToken,
} from "./orderTracking";

const secret = "unit-test-order-tracking-secret-with-more-than-32-characters";

describe("orderTracking", () => {
  it("creates a token that validates only for the matching order", () => {
    const token = createOrderTrackingToken(42, "MD-ORDER-42", secret);

    expect(token).toBeTruthy();
    expect(verifyOrderTrackingToken(token ?? undefined, 42, "MD-ORDER-42", secret)).toBe(true);
    expect(verifyOrderTrackingToken(token ?? undefined, 43, "MD-ORDER-42", secret)).toBe(false);
    expect(verifyOrderTrackingToken(token ?? undefined, 42, "MD-ORDER-43", secret)).toBe(false);
  });

  it("rejects an expired token and a token signed with another secret", () => {
    const expired = createOrderTrackingToken(42, "MD-ORDER-42", secret, -1);
    const valid = createOrderTrackingToken(42, "MD-ORDER-42", secret);

    expect(verifyOrderTrackingToken(expired ?? undefined, 42, "MD-ORDER-42", secret)).toBe(false);
    expect(verifyOrderTrackingToken(valid ?? undefined, 42, "MD-ORDER-42", "different-secret")).toBe(false);
  });

  it("builds a tracking URL without exposing the customer's phone number", () => {
    const url = new URL(buildOrderTrackingUrl("MD-ORDER-42", "signed-token"));

    expect(url.pathname).toBe("/pedido/MD-ORDER-42");
    expect(url.searchParams.get("trackingToken")).toBe("signed-token");
    expect(url.searchParams.has("customerPhone")).toBe(false);
    expect(url.searchParams.has("phone")).toBe(false);
  });
});
