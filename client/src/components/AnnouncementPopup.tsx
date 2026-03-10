import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "..//components/ui/button";

interface Popup {
  id: number;
  title: string;
  description?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
}

interface AnnouncementPopupProps {
  popup: Popup;
}

export default function AnnouncementPopup({ popup }: AnnouncementPopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasBeenShown, setHasBeenShown] = useState(false);

  useEffect(() => {
    // Check if popup has been shown in this session
    const popupShownKey = `popup_shown_${popup.id}`;
    if (!sessionStorage.getItem(popupShownKey)) {
      // Show popup after a short delay
      const timer = setTimeout(() => {
        setIsOpen(true);
        sessionStorage.setItem(popupShownKey, "true");
        setHasBeenShown(true);
      }, 2000);

      return () => clearTimeout(timer);
    } else {
      setHasBeenShown(true);
    }
  }, [popup.id]);

  if (!isOpen) return null;

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleClick = () => {
    if (popup.linkUrl) {
      if (popup.linkUrl.startsWith("http")) {
        window.open(popup.linkUrl, "_blank");
      } else {
        window.location.href = popup.linkUrl;
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="relative bg-white rounded-lg shadow-lg max-w-md w-full overflow-hidden">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 p-1 hover:bg-gray-100 rounded transition-colors z-10"
          aria-label="Close popup"
        >
          <X className="h-6 w-6 text-gray-600" />
        </button>

        {/* Popup Image */}
        <div
          className="relative w-full h-64 cursor-pointer overflow-hidden"
          onClick={handleClick}
        >
          <img
            src={popup.imageUrl}
            alt={popup.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        </div>

        {/* Popup Content */}
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-2">{popup.title}</h2>
          {popup.description && (
            <p className="text-gray-600 mb-4">{popup.description}</p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleClose}
            >
              Fechar
            </Button>
            {popup.linkUrl && (
              <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                onClick={handleClick}
              >
                Saiba Mais
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
