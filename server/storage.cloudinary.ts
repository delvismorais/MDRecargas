import { v2 as cloudinary } from "cloudinary";
import { ENV } from "./_core/env";

// Configuração do Cloudinary
cloudinary.config({
  cloud_name: ENV.cloudinaryCloudName,
  api_key: ENV.cloudinaryApiKey,
  api_secret: ENV.cloudinaryApiSecret,
  secure: true,
});

/**
 * Faz o upload de um arquivo para o Cloudinary.
 * @param relKey Chave relativa (usada como nome público/pasta).
 * @param data Buffer ou string do arquivo.
 * @param contentType Tipo de conteúdo (mime-type).
 * @returns Objeto com a chave e a URL pública.
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  // Define a pasta de upload no Cloudinary
  const folder = relKey.split("/")[0] || "morasio-digital";
  const public_id = relKey.split("/").slice(1).join("/").replace(/\.[^/.]+$/, "");

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        public_id: public_id,
        resource_type: "auto",
        fetch_format: "auto",
        quality: "auto",
      },
      (error, result) => {
        if (error) {
          console.error("Erro no upload para o Cloudinary:", error);
          reject(new Error("Falha ao fazer upload para o serviço de armazenamento."));
        } else if (result) {
          resolve({
            key: result.public_id,
            url: result.secure_url,
          });
        }
      }
    );

    // Escreve os dados no stream
    uploadStream.end(Buffer.from(data));
  });
}

/**
 * Função de download (não implementada, pois o Cloudinary usa URLs públicas).
 */
export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  // Como o Cloudinary usa URLs públicas, podemos construir a URL diretamente
  // ou retornar um erro se a função for chamada.
  throw new Error("storageGet não é suportado no Cloudinary. Use a URL pública.");
}
