import { useState, useRef } from "react";
import { Button } from "..//components/ui/button";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";

interface DragDropUploadProps {
  onFileSelect: (file: File, preview: string) => void;
  accept?: string;
  maxSize?: number; // em bytes
  label?: string;
  previewUrl?: string;
  onRemove?: () => void;
  compress?: boolean; // Compressão automática para imagens
}

export default function DragDropUpload({
  onFileSelect,
  accept = "image/*",
  maxSize = 5 * 1024 * 1024, // 5MB padrão
  label = "Clique para selecionar ou arraste um arquivo",
  previewUrl,
  onRemove,
  compress = true,
}: DragDropUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = async (file: File): Promise<File> => {
    if (!compress || !file.type.startsWith("image/")) {
      return file;
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Reduzir tamanho se maior que 1920px
          if (width > 1920 || height > 1920) {
            const ratio = Math.min(1920 / width, 1920 / height);
            width *= ratio;
            height *= ratio;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: "image/jpeg",
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            },
            "image/jpeg",
            0.8 // qualidade 80%
          );
        };
      };
    });
  };

  const handleFile = async (file: File) => {
    if (file.size > maxSize) {
      toast.error(
        `Arquivo muito grande. Máximo ${(maxSize / 1024 / 1024).toFixed(0)}MB.`
      );
      return;
    }

    setIsCompressing(true);
    try {
      const processedFile = await compressImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        onFileSelect(processedFile, e.target?.result as string);
      };
      reader.readAsDataURL(processedFile);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
    // Reset input para permitir selecionar o mesmo arquivo novamente
    e.target.value = "";
  };

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  if (previewUrl) {
    return (
      <div className="space-y-4">
        <div className="relative w-full">
          {previewUrl.startsWith("data:") ? (
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full h-48 object-cover rounded-lg"
            />
          ) : (
            <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <img
                src={previewUrl}
                alt="Preview"
                className="max-w-full max-h-full object-contain"
              />
            </div>
          )}
          {onRemove && (
            <button
              onClick={onRemove}
              className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleButtonClick}
          disabled={isCompressing}
        >
          {isCompressing ? "Comprimindo..." : "Alterar Arquivo"}
        </Button>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
        isDragging
          ? "border-blue-500 bg-blue-50"
          : "border-gray-300 hover:border-gray-400"
      }`}
      onClick={handleButtonClick}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
        disabled={isCompressing}
      />
      <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
      <p className="text-sm text-muted-foreground mb-2">{label}</p>
      <Button
        type="button"
        variant="outline"
        onClick={(e) => {
          e.stopPropagation();
          handleButtonClick();
        }}
        disabled={isCompressing}
      >
        {isCompressing ? "Comprimindo..." : "Selecionar Arquivo"}
      </Button>
    </div>
  );
}
