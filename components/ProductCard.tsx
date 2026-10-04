"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import { addToCart } from "@/app/actions/cart";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  index: number;
}

export default function ProductCard({ id, name, price, imageUrl, category, index }: ProductCardProps) {
  const [isPending, startTransition] = useTransition();
  const [showToast, setShowToast] = useState(false);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    startTransition(() => {
      addToCart(id, 1).then(() => {
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      });
    });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.1 }}
        className="group relative card-urbiko overflow-hidden hover:-translate-y-1 hover:shadow-[0_10px_20px_rgba(68,194,207,0.1)] transition-all duration-300"
      >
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
            <span className="font-bold text-xl text-white">
              ${price.toFixed(2)}
            </span>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleAddToCart}
              disabled={isPending}
              className="bg-primary text-black p-2.5 rounded-sm hover:bg-[#5ce1ee] transition-colors shadow-[0_0_10px_rgba(68,194,207,0.2)] hover:shadow-[0_0_15px_rgba(68,194,207,0.5)] disabled:opacity-50 disabled:cursor-wait"
            >
              <ShoppingCart className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Toast Notification */}
      {showToast && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          className="fixed bottom-8 right-8 bg-[#111] border border-[#44c2cf]/50 text-white px-6 py-4 rounded-xl shadow-[0_0_15px_rgba(68,194,207,0.2)] z-50 flex items-center"
        >
          <div className="bg-[#44c2cf]/20 p-2 rounded-full mr-3">
            <ShoppingCart className="w-5 h-5 text-[#44c2cf]" />
          </div>
          <div>
            <p className="font-bold text-[#44c2cf]">¡Añadido con éxito!</p>
            <p className="text-sm text-gray-400">El producto se agregó a tu carrito.</p>
          </div>
        </motion.div>
      )}
    </>
  );
}
