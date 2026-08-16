import { beforeEach, describe, expect, it } from "vitest";
import {
  AFFILIATE_STORAGE_EXPIRY_KEY,
  AFFILIATE_STORAGE_KEY,
  captureAffiliateCodeFromUrl,
  getStoredAffiliateCode,
  normalizeAffiliateCode,
  persistAffiliateCode,
} from "./affiliate";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
  };
}

const storage = createStorage();
const fakeWindow = {
  location: { search: "" },
};

beforeEach(() => {
  storage.clear();
  fakeWindow.location.search = "";
  Object.defineProperty(globalThis, "window", {
    value: fakeWindow,
    configurable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true,
  });
  Object.defineProperty(fakeWindow, "localStorage", {
    value: storage,
    configurable: true,
  });
});

describe("affiliate tracking", () => {
  it("normalizes codes consistently", () => {
    expect(normalizeAffiliateCode(" md joao 123 ")).toBe("MDJOAO123");
  });

  it("captures ref and convite parameters", () => {
    fakeWindow.location.search = "?ref=mdjoao123";
    expect(captureAffiliateCodeFromUrl()).toBe("MDJOAO123");
    expect(getStoredAffiliateCode()).toBe("MDJOAO123");

    fakeWindow.location.search = "?convite=mdmaria456";
    expect(captureAffiliateCodeFromUrl()).toBe("MDMARIA456");
  });

  it("does not reuse an expired code", () => {
    persistAffiliateCode("MDOLD123");
    storage.setItem(AFFILIATE_STORAGE_EXPIRY_KEY, String(Date.now() - 1));
    expect(getStoredAffiliateCode()).toBe("");
    expect(storage.getItem(AFFILIATE_STORAGE_KEY)).toBeNull();
  });
});
