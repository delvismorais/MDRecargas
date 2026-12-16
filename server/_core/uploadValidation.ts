export const PROOF_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_PROOF_BASE64_LENGTH = 7 * 1024 * 1024;

export function decodeProofUpload(fileData: string, mimeType: string): Buffer {
  if (!PROOF_MIME_TYPES.includes(mimeType as (typeof PROOF_MIME_TYPES)[number])) {
    throw new Error("Formato de comprovativo não permitido.");
  }
  if (!fileData || fileData.length > MAX_PROOF_BASE64_LENGTH) {
    throw new Error("Dados do comprovativo vazios ou acima do limite permitido.");
  }
  const padding = fileData.endsWith("==") ? 2 : fileData.endsWith("=") ? 1 : 0;
  const unpadded = padding ? fileData.slice(0, -padding) : fileData;
  if (
    fileData.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+$/.test(unpadded) ||
    (padding === 1 && unpadded.length % 4 !== 3) ||
    (padding === 2 && unpadded.length % 4 !== 2)
  ) {
    throw new Error("Os dados do comprovativo não estão em base64 válido.");
  }

  const buffer = Buffer.from(fileData, "base64");
  if (!buffer.length || buffer.length > MAX_PROOF_SIZE_BYTES || buffer.toString("base64") !== fileData) {
    throw new Error("O comprovativo deve ter no máximo 5 MB e estar em base64 válido.");
  }

  const matchesMime = (() => {
    switch (mimeType) {
      case "image/jpeg":
        return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      case "image/png":
        return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      case "image/webp":
        return buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
      case "application/pdf":
        return buffer.length >= 5 && buffer.toString("ascii", 0, 5) === "%PDF-";
      default:
        return false;
    }
  })();

  if (!matchesMime) throw new Error("O conteúdo do comprovativo não corresponde ao tipo de arquivo informado.");
  return buffer;
}

export function sanitizeUploadFilename(fileName: string): string {
  const baseName = fileName.replace(/\\/g, "/").split("/").pop() || "comprovativo";
  return baseName.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 120) || "comprovativo";
}
