"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleWishlist } from "@/app/actions/wishlist";
import { useRouter } from "next/navigation";

interface WishlistButtonProps {
  productId: string;
  initialIsWished: boolean;
}

export default function WishlistButton({ productId, initialIsWished }: WishlistButtonProps) {
  const [isWished, setIsWished] = useState(initialIsWished);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault(); // Evitar que el link de la tarjeta de producto se dispare
    
    // Optimistic update
    setIsWished(!isWished);
    
    startTransition(() => {
      toggleWishlist(productId).then((res) => {
        if (res.error === 'No_Session') {
          // Revert and redirect
          setIsWished(isWished);
          router.push('/login');
        } else if (res.error) {
          // Revert
          setIsWished(isWished);
        } else if (res.success) {
          setIsWished(res.isWished!);
        }
      });
    });
  };

  return (
    <button 
      onClick={handleToggle}
      disabled={isPending}
      className={`absolute top-4 right-4 z-10 p-2 rounded-full backdrop-blur-sm border transition-all ${
        isWished 
          ? 'bg-red-500/20 border-red-500 text-red-500 hover:bg-red-500/30' 
          : 'bg-[#1a1a1a]/80 border-[#333] text-gray-400 hover:text-red-500 hover:border-red-500/50'
      }`}
      aria-label="Agregar a favoritos"
    >
      <Heart className={`w-4 h-4 ${isWished ? 'fill-current' : ''}`} />
    </button>
  );
}
