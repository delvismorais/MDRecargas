import { Button } from "..//components/ui/button";
import { Copy, Facebook, MessageCircle, Share2, Twitter } from "lucide-react";
import { toast } from "sonner";

interface ShareButtonsProps {
  title: string;
  url: string;
  excerpt?: string;
}

export default function ShareButtons({ title, url, excerpt }: ShareButtonsProps) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const encodedExcerpt = encodeURIComponent(excerpt || "");

  const handleCopyLink = () => {
    navigator.clipboard.writeText(url);
    toast.success("Link copiado para a área de transferência!");
  };

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    instagram: `https://www.instagram.com/`, // Instagram não suporta share direto via URL
  };

  const handleShare = (platform: string) => {
    if (platform === "instagram") {
      toast.info("Abra o Instagram e compartilhe manualmente");
      return;
    }

    const url = shareLinks[platform as keyof typeof shareLinks];
    if (url) {
      window.open(url, "_blank", "width=600,height=400");
    }
  };

  return (
    <div className="flex flex-wrap gap-2 items-center">
      <span className="text-sm font-medium text-muted-foreground">Compartilhar:</span>
      
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopyLink}
        className="gap-2"
        title="Copiar link"
      >
        <Copy className="h-4 w-4" />
        <span className="hidden sm:inline">Copiar Link</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleShare("facebook")}
        className="gap-2 hover:bg-blue-50"
        title="Compartilhar no Facebook"
      >
        <Facebook className="h-4 w-4" />
        <span className="hidden sm:inline">Facebook</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleShare("twitter")}
        className="gap-2 hover:bg-sky-50"
        title="Compartilhar no Twitter"
      >
        <Twitter className="h-4 w-4" />
        <span className="hidden sm:inline">Twitter</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleShare("whatsapp")}
        className="gap-2 hover:bg-green-50"
        title="Compartilhar no WhatsApp"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">WhatsApp</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleShare("instagram")}
        className="gap-2 hover:bg-pink-50"
        title="Compartilhar no Instagram"
      >
        <Share2 className="h-4 w-4" />
        <span className="hidden sm:inline">Instagram</span>
      </Button>
    </div>
  );
}
