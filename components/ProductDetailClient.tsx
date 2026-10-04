"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, Star, ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { addToCart } from "@/app/actions/cart";

interface Variant {
  id: string;
  sizeUs: string;
  colorName: string;
  available: number;
  price: number;
}

interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: { name: string };
  images: { url: string; isPrimary: boolean }[];
  variants?: Variant[];
}

export default function ProductDetailClient({ product }: { product: Product }) {
  const [isPending, startTransition] = useTransition();
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [toastMessage, setToastMessage] = useState("");
  
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(
    Math.max(0, product.images.findIndex(img => img.isPrimary))
  );

  const selectedVariant = product.variants?.find(v => v.id === selectedVariantId);
  const displayPrice = selectedVariant ? selectedVariant.price : product.price;

  if (selectedVariant && quantity > selectedVariant.available) {
    setQuantity(Math.max(1, selectedVariant.available));
  }

  const handleAddToCart = () => {
    if (!selectedVariantId) return;

    startTransition(() => {
      addToCart(selectedVariantId, quantity).then((res) => {
        if (res?.error) {
          setToastType("error");
          setToastMessage(res.error);
          setShowToast(true);
          setTimeout(() => setShowToast(false), 4000);
          return;
        }
        setToastType("success");
        setToastMessage("El producto se agregó a tu carrito.");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      });
    });
  };

  const getImageUrl = (path: string) => {
    return path.startsWith('/') ? path : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${path}`;
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? product.images.length - 1 : prev - 1));
  };

  const currentImageUrl = product.images.length > 0 
    ? getImageUrl(product.images[currentImageIndex].url)
    : '/images/sneaker-1.jpg'; // fallback fallback

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
      <Link href="/catalog" className="inline-flex items-center text-gray-400 hover:text-[#44c2cf] mb-8 transition-colors">
        <ArrowLeft className="w-5 h-5 mr-2" />
        Volver al catálogo
      </Link>
      
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
        {/* GALERÍA DE IMÁGENES (CARRUSEL) */}
        <div className="flex flex-col gap-4">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="aspect-square bg-[#0a0a0a] rounded-3xl p-8 flex items-center justify-center border border-[#1a1a1a] shadow-[0_0_20px_rgba(68,194,207,0.1)] relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#44c2cf]/5 to-transparent pointer-events-none" />
            
            <AnimatePresence mode="wait">
              <motion.img
                key={currentImageIndex}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                transition={{ duration: 0.3 }}
                src={currentImageUrl}
                alt={`${product.name} - Vista ${currentImageIndex + 1}`}
                className="w-full h-full object-contain mix-blend-lighten opacity-90 relative z-10"
              />
            </AnimatePresence>

            {product.images.length > 1 && (
              <>
                <button 
                  onClick={prevImage}
                  className="absolute left-4 z-20 bg-black/50 hover:bg-black/80 text-white p-3 rounded-full border border-[#333] backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button 
                  onClick={nextImage}
                  className="absolute right-4 z-20 bg-black/50 hover:bg-black/80 text-white p-3 rounded-full border border-[#333] backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </motion.div>

          {/* Miniaturas */}
          {product.images.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`w-20 h-20 flex-shrink-0 bg-[#0a0a0a] rounded-xl border transition-all overflow-hidden p-2
                    ${currentImageIndex === idx ? 'border-[#44c2cf] shadow-[0_0_10px_rgba(68,194,207,0.3)]' : 'border-[#1a1a1a] hover:border-[#333] opacity-70 hover:opacity-100'}`}
                >
                  <img src={getImageUrl(img.url)} className="w-full h-full object-contain mix-blend-lighten" alt="Miniatura" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detalles del Producto */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-10 px-4 sm:px-0 lg:mt-0 flex flex-col justify-center"
        >
          <div className="mb-2 flex gap-2">
            <span className="text-[#44c2cf] font-semibold tracking-wide uppercase text-sm bg-[#44c2cf]/10 px-3 py-1 rounded-sm border border-[#44c2cf]/20">
              {product.category.name}
            </span>
            {selectedVariant && (
              <span className="text-gray-300 font-semibold tracking-wide text-sm bg-[#222] px-3 py-1 rounded-sm border border-[#333]">
                {selectedVariant.colorName}
              </span>
            )}
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl font-heading">
            {product.name}
          </h1>
          
          <div className="mt-4 flex items-center">
            <div className="flex items-center text-[#44c2cf]">
              {[0, 1, 2, 3, 4].map((rating) => (
                <Star key={rating} className="h-5 w-5 fill-current opacity-80" />
              ))}
            </div>
            <p className="ml-3 text-sm text-gray-400">Edición Exclusiva</p>
          </div>

          <div className="mt-6">
            <h2 className="sr-only">Product information</h2>
            <p className="text-4xl text-white font-bold">${displayPrice.toFixed(2)}</p>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-200 border-b border-[#222] pb-2">Talla (US)</h3>
            <div className="mt-4 grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.variants?.map((variant) => {
                const isOutOfStock = variant.available <= 0;
                const isSelected = selectedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    disabled={isOutOfStock}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={`
                      py-3 rounded-md font-mono text-center border transition-all
                      ${isSelected ? 'bg-[#44c2cf] text-black border-[#44c2cf] font-bold shadow-[0_0_10px_rgba(68,194,207,0.5)]' : 
                        isOutOfStock ? 'bg-black text-gray-700 border-[#222] cursor-not-allowed opacity-50' : 
                        'bg-[#111] text-gray-300 border-[#333] hover:border-[#44c2cf]/50 hover:bg-[#1a1a1a]'}
                    `}
                  >
                    {variant.sizeUs}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-200 border-b border-[#222] pb-2">Descripción</h3>
            <div className="mt-4 text-base text-gray-400 space-y-6 leading-relaxed">
              <p>{product.description}</p>
            </div>
          </div>
          
          <div className="mt-6 flex flex-col gap-4">
            {selectedVariant ? (
              <p className={`text-sm ${selectedVariant.available > 0 ? 'text-green-400' : 'text-red-500'}`}>
                Stock disponible: <span className="font-bold">{selectedVariant.available} unidades</span>
              </p>
            ) : (
              <p className="text-sm text-yellow-500">
                Selecciona una talla para ver disponibilidad
              </p>
            )}
            
            {/* Quantity Selector */}
            {selectedVariant && selectedVariant.available > 0 && (
              <div className="flex items-center gap-4">
                <span className="text-gray-400 text-sm">Cantidad:</span>
                <div className="flex items-center bg-[#111] border border-[#333] rounded-md">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="px-3 py-1 text-gray-400 hover:text-white disabled:opacity-50"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono text-white">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(Math.min(selectedVariant.available, quantity + 1))}
                    disabled={quantity >= selectedVariant.available}
                    className="px-3 py-1 text-gray-400 hover:text-white disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 flex">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAddToCart}
              disabled={isPending || !selectedVariantId || (selectedVariant?.available === 0)}
              className="max-w-xs flex-1 bg-[#44c2cf] border border-transparent rounded-sm py-4 px-8 flex items-center justify-center text-base font-bold text-black hover:bg-[#5ce1ee] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#44c2cf] sm:w-full shadow-[0_0_15px_rgba(68,194,207,0.3)] hover:shadow-[0_0_25px_rgba(68,194,207,0.6)] transition-all uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              {isPending ? 'Procesando...' : (!selectedVariantId ? 'Elige una talla' : `Añadir ${quantity > 1 ? quantity : ''} al Carrito`)}
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* Toast Notification */}
      {showToast && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          className={`fixed bottom-8 right-8 bg-[#111] border px-6 py-4 rounded-xl shadow-lg z-50 flex items-center
            ${toastType === 'success' ? 'border-[#44c2cf]/50 shadow-[#44c2cf]/20 text-white' : 'border-red-500/50 shadow-red-500/20 text-white'}`}
        >
          <div className={`p-2 rounded-full mr-3 ${toastType === 'success' ? 'bg-[#44c2cf]/20' : 'bg-red-500/20'}`}>
            <ShoppingCart className={`w-5 h-5 ${toastType === 'success' ? 'text-[#44c2cf]' : 'text-red-500'}`} />
          </div>
          <div>
            <p className={`font-bold ${toastType === 'success' ? 'text-[#44c2cf]' : 'text-red-500'}`}>
              {toastType === 'success' ? '¡Añadido con éxito!' : 'No se pudo agregar'}
            </p>
            <p className="text-sm text-gray-400">{toastMessage}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
