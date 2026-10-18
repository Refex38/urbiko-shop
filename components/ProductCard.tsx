"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";

import WishlistButton from "./WishlistButton";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  compareAtPrice?: number | null;
  imageUrl: string;
  category: string;
  index: number;
  initialIsWished?: boolean;
  isTradeIn?: boolean;
  conditionGrade?: string | null;
}

export default function ProductCard({ 
  id, 
  name, 
  price, 
  compareAtPrice,
  imageUrl, 
  category, 
  index, 
  initialIsWished = false,
  isTradeIn = false,
  conditionGrade
}: ProductCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="group relative card-urbiko overflow-hidden hover:-translate-y-1 transition-all duration-300 hover:shadow-[0_10px_20px_rgba(68,194,207,0.1)] flex flex-col h-full"
    >
      <WishlistButton productId={id} initialIsWished={initialIsWished} />

      <Link href={`/products/${id}`} className="block relative">
        <div className="aspect-square bg-[#0c0c0c] relative overflow-hidden flex items-center justify-center">
          <motion.img
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3 }}
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start z-10 pointer-events-none">
            <span className="bg-[#121212]/85 backdrop-blur-md px-2.5 py-0.5 rounded-sm text-[10px] font-mono uppercase font-bold text-gray-200 border border-[#2a2a2a]">
              {category}
            </span>
            {isTradeIn && (
              <span className="bg-[#121212]/90 backdrop-blur-md text-amber-400 border border-amber-500/40 px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold tracking-wider uppercase flex items-center gap-1 shadow-sm">
                <RefreshCw className="w-2.5 h-2.5" />
                Trade-In {conditionGrade ? `• ${conditionGrade.split(' ')[0]}` : ''}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between">
        <Link href={`/products/${id}`} className="block mb-3">
          <h3 className="font-semibold text-base sm:text-lg text-white group-hover:text-[#44c2cf] transition-colors line-clamp-1 font-heading uppercase tracking-wide">
            {name}
          </h3>
        </Link>

        <div className="pt-3 border-t border-[#1a1a1a] flex items-end justify-between gap-3">
          <div className="flex flex-col min-w-0">
            {compareAtPrice && compareAtPrice > price && (
              <span className="line-through text-xs text-gray-500 font-mono truncate mb-0.5">
                ${compareAtPrice.toFixed(2)}
              </span>
            )}
            <span className="font-bold text-lg sm:text-xl font-mono text-white truncate">
              ${price.toFixed(2)}
            </span>
          </div>
          <Link
            href={`/products/${id}`}
            className="shrink-0 text-[11px] font-bold px-3 py-2 rounded-sm transition-all uppercase tracking-wider font-mono whitespace-nowrap bg-[#44c2cf]/10 border border-[#44c2cf]/40 text-[#44c2cf] hover:bg-[#44c2cf] hover:text-black"
          >
            Ver Opciones
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
