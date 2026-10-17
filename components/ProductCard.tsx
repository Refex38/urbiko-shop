"use client";

import Link from "next/link";
import { motion } from "framer-motion";

import WishlistButton from "./WishlistButton";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  index: number;
  initialIsWished?: boolean;
}

export default function ProductCard({ id, name, price, imageUrl, category, index, initialIsWished = false }: ProductCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="group relative card-urbiko overflow-hidden hover:-translate-y-1 hover:shadow-[0_10px_20px_rgba(68,194,207,0.1)] transition-all duration-300"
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
          <div className="absolute top-4 left-4">
            <span className="bg-[#1a1a1a]/90 backdrop-blur-sm px-3 py-1 rounded-sm text-xs font-semibold text-gray-200 border border-[#333]">
              {category}
            </span>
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
          <span className="font-bold text-lg sm:text-xl text-white font-mono">
            ${price.toFixed(2)}
          </span>
          <Link
            href={`/products/${id}`}
            className="bg-[#44c2cf]/10 border border-[#44c2cf]/40 text-[#44c2cf] text-[11px] font-bold px-3 py-1.5 rounded-sm hover:bg-[#44c2cf] hover:text-black transition-all uppercase tracking-wider font-mono"
          >
            Ver Opciones
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
