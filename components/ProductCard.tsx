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
      className={`group relative card-urbiko overflow-hidden hover:-translate-y-1 transition-all duration-300 ${
        isTradeIn 
          ? 'hover:shadow-[0_10px_20px_rgba(245,158,11,0.15)] border-amber-500/30' 
          : 'hover:shadow-[0_10px_20px_rgba(68,194,207,0.1)]'
      }`}
    >
      <WishlistButton productId={id} initialIsWished={initialIsWished} />

      <Link href={`/products/${id}`}>
        <div className="aspect-square bg-[#0a0a0a] relative overflow-hidden flex items-center justify-center p-6">
          <motion.img
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.3 }}
            src={imageUrl}
            alt={name}
            className="w-full h-full object-contain mix-blend-lighten opacity-90 group-hover:opacity-100 transition-opacity"
          />
          <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
            <span className="bg-[#1a1a1a]/90 backdrop-blur-sm px-2.5 py-0.5 rounded-sm text-[11px] font-semibold text-gray-200 border border-[#333]">
              {category}
            </span>
            {isTradeIn && (
              <span className="bg-amber-500/20 backdrop-blur-sm text-amber-400 border border-amber-500/50 px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold tracking-wider uppercase flex items-center gap-1 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                <RefreshCw className="w-2.5 h-2.5" />
                Trade-In {conditionGrade ? `• ${conditionGrade.split(' ')[0]}` : ''}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="p-5">
        <Link href={`/products/${id}`}>
          <h3 className="font-semibold text-lg text-white group-hover:text-primary transition-colors line-clamp-1 font-heading">
            {name}
          </h3>
        </Link>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className={`font-bold text-lg sm:text-xl font-mono ${isTradeIn ? 'text-amber-400' : 'text-white'}`}>
              ${price.toFixed(2)}
            </span>
            {compareAtPrice && compareAtPrice > price && (
              <span className="line-through text-xs text-gray-500 font-mono">
                ${compareAtPrice.toFixed(2)}
              </span>
            )}
          </div>
          <Link
            href={`/products/${id}`}
            className={`text-[11px] font-bold px-3 py-1.5 rounded-sm transition-all uppercase tracking-wider font-mono ${
              isTradeIn 
                ? 'bg-amber-500/10 border border-amber-500/40 text-amber-400 hover:bg-amber-500 hover:text-black' 
                : 'bg-[#44c2cf]/10 border border-[#44c2cf]/40 text-[#44c2cf] hover:bg-[#44c2cf] hover:text-black'
            }`}
          >
            Ver Opciones
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
