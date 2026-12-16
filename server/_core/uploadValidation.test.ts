import { describe, expect, it } from "vitest";
import { decodeProofUpload, sanitizeUploadFilename } from "./uploadValidation";

function toBase64(bytes: number[]): string {
  return Buffer.from(bytes).toString("base64");
}

describe("proof upload validation", () => {
  it("accepts valid JPEG, PNG, WEBP and PDF signatures", () => {
    expect(decodeProofUpload(toBase64([0xff, 0xd8, 0xff, 0x00]), "image/jpeg").length).toBe(4);
    expect(decodeProofUpload(toBase64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png").length).toBe(8);
    expect(decodeProofUpload(toBase64([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), "image/webp").length).toBe(12);
    expect(decodeProofUpload(toBase64([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]), "application/pdf").length).toBe(6);
  });

  it("rejects invalid base64, mismatched MIME types and files above 5 MiB", () => {
    expect(() => decodeProofUpload("%%%", "image/jpeg")).toThrow(/base64/i);
    expect(() => decodeProofUpload(toBase64([0x00, 0x01, 0x02]), "image/jpeg")).toThrow(/não corresponde/i);
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 0x41).toString("base64");
    expect(() => decodeProofUpload(oversized, "application/pdf")).toThrow(/5 MB/i);
  });

  it("strips path components and unsafe filename characters", () => {
    expect(sanitizeUploadFilename("../../my receipt?.pdf")).toBe("my_receipt_.pdf");
  });
});
