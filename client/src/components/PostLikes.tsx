import { useState, useEffect } from "react";
import { Button } from "..//components/ui/button";
import { Heart } from "lucide-react";

interface PostLikesProps {
  postId: number;
  initialLikes?: number;
}

export default function PostLikes({ postId, initialLikes = 0 }: PostLikesProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [isLiked, setIsLiked] = useState(false);

  // Carregar estado de like do localStorage
  useEffect(() => {
    const likedPosts = JSON.parse(localStorage.getItem("likedPosts") || "{}");
    if (likedPosts[postId]) {
      setIsLiked(true);
    }
  }, [postId]);

  const handleLike = () => {
    const likedPosts = JSON.parse(localStorage.getItem("likedPosts") || "{}");

    if (isLiked) {
      // Remover like
      setLikes(Math.max(0, likes - 1));
      delete likedPosts[postId];
    } else {
      // Adicionar like
      setLikes(likes + 1);
      likedPosts[postId] = true;
    }

    localStorage.setItem("likedPosts", JSON.stringify(likedPosts));
    setIsLiked(!isLiked);
  };

  return (
    <Button
      onClick={handleLike}
      variant="outline"
      size="sm"
      className={`gap-2 ${isLiked ? "bg-red-50 border-red-300" : ""}`}
    >
      <Heart
        className={`h-4 w-4 ${isLiked ? "fill-red-500 text-red-500" : ""}`}
      />
      <span className="text-xs font-medium">{likes}</span>
    </Button>
  );
}
