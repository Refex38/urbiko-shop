"use client";

import { useState, useTransition, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, ArrowLeft, ChevronLeft, ChevronRight, Palette, Check, RefreshCw, ShieldCheck, Box, Sparkles } from "lucide-react";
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
  compareAtPrice?: number | null;
  description: string;
  category: { name: string };
  images: { url: string; isPrimary: boolean; colorName?: string | null }[];
  variants?: Variant[];
  isTradeIn?: boolean;
  tradeInData?: any;
}

export default function ProductDetailClient({ product }: { product: Product }) {
  const [isPending, startTransition] = useTransition();
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [toastMessage, setToastMessage] = useState("");

  // Extract unique colors available across variants
  const availableColors = useMemo(() => {
    return Array.from(new Set(product.variants?.map(v => v.colorName?.trim()).filter(Boolean) || []));
  }, [product.variants]);

  const [selectedColor, setSelectedColor] = useState<string>(availableColors[0] || "");
  const [quantity, setQuantity] = useState<number>(1);

  // Filter gallery images corresponding to the selected colorway
  const displayedImages = useMemo(() => {
    if (!selectedColor) return product.images;
    const colorSpecific = product.images.filter(img => 
      img.colorName && img.colorName.trim().toLowerCase() === selectedColor.trim().toLowerCase()
    );
    // If photos exist for this specific colorway, show them; otherwise fallback to all product images
    return colorSpecific.length > 0 ? colorSpecific : product.images;
  }, [product.images, selectedColor]);

  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  // Filter and DEDUPLICATE sizes for the active colorway so no size repeats
  const availableSizesForColor = useMemo(() => {
    const rawList = product.variants?.filter(v => 
      !selectedColor || v.colorName?.trim().toLowerCase() === selectedColor.trim().toLowerCase()
    ) || [];

    const uniqueMap = new Map<string, Variant>();
    rawList.forEach(v => {
      if (!uniqueMap.has(v.sizeUs)) {
        uniqueMap.set(v.sizeUs, v);
      } else {
        const existing = uniqueMap.get(v.sizeUs)!;
        if (v.available > existing.available) {
          uniqueMap.set(v.sizeUs, v);
        }
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) => Number(a.sizeUs) - Number(b.sizeUs));
  }, [product.variants, selectedColor]);

  // Selected variant state: default to first in-stock variant of active color
  const [selectedVariantId, setSelectedVariantId] = useState<string>(() => {
    const firstInStock = availableSizesForColor.find(v => v.available > 0);
    return firstInStock ? firstInStock.id : (availableSizesForColor[0]?.id || "");
  });

  const selectedVariant = product.variants?.find(v => v.id === selectedVariantId);
  const displayPrice = selectedVariant ? selectedVariant.price : product.price;

  const handleColorChange = (newColor: string) => {
    setSelectedColor(newColor);
    setCurrentImageIndex(0);

    // Filter variants for the newly selected color
    const nextSizes = product.variants?.filter(v => 
      v.colorName?.trim().toLowerCase() === newColor.trim().toLowerCase()
    ) || [];

    // Try keeping the same size if it exists in the new color; otherwise pick first available
    const currentSize = selectedVariant?.sizeUs;
    const sameSizeInNewColor = nextSizes.find(v => v.sizeUs === currentSize);

    if (sameSizeInNewColor) {
      setSelectedVariantId(sameSizeInNewColor.id);
    } else {
      const firstInStock = nextSizes.find(v => v.available > 0) || nextSizes[0];
      if (firstInStock) setSelectedVariantId(firstInStock.id);
    }
  };

  if (selectedVariant && quantity > selectedVariant.available && selectedVariant.available > 0) {
    setQuantity(selectedVariant.available);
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

  const safeImageIndex = Math.min(currentImageIndex, Math.max(0, displayedImages.length - 1));

  const nextImage = () => {
    if (displayedImages.length <= 1) return;
    setCurrentImageIndex((prev) => (prev + 1) % displayedImages.length);
  };

  const prevImage = () => {
    if (displayedImages.length <= 1) return;
    setCurrentImageIndex((prev) => (prev === 0 ? displayedImages.length - 1 : prev - 1));
  };

  const currentImageUrl = displayedImages.length > 0
    ? getImageUrl(displayedImages[safeImageIndex].url)
    : '/images/sneaker-1.jpg';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative">
      <Link href="/catalog" className="inline-flex items-center text-gray-400 hover:text-[#44c2cf] mb-8 transition-colors text-xs font-mono uppercase tracking-wider">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver al catálogo
      </Link>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
        {/* Galería de Fotos filtrada por Color */}
        <div className="flex flex-col gap-4">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="aspect-square bg-[#0a0a0a] rounded-sm p-6 sm:p-8 flex items-center justify-center border border-[#262626] relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#44c2cf]/5 to-transparent pointer-events-none" />

            <AnimatePresence mode="wait">
              <motion.img
                key={`${selectedColor}_${safeImageIndex}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.25 }}
                src={currentImageUrl}
                alt={`${product.name} - ${selectedColor || 'Vista'} ${safeImageIndex + 1}`}
                className="w-full h-full object-contain mix-blend-lighten opacity-95 relative z-10"
              />
            </AnimatePresence>

            {displayedImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  className="absolute left-3 z-20 bg-black/70 hover:bg-black text-white p-2.5 rounded-sm border border-[#333] opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-3 z-20 bg-black/70 hover:bg-black text-white p-2.5 rounded-sm border border-[#333] opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Foto siguiente"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </motion.div>

          {/* Miniaturas de la galería */}
          {displayedImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {displayedImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`w-20 h-20 flex-shrink-0 bg-[#0a0a0a] rounded-sm border transition-all overflow-hidden p-2 ${
                    safeImageIndex === idx 
                      ? 'border-[#44c2cf] shadow-[0_0_10px_#44c2cf33]' 
                      : 'border-[#262626] hover:border-[#444] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={getImageUrl(img.url)} className="w-full h-full object-contain mix-blend-lighten" alt="Miniatura" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Información, Colorways y Tallas */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-10 px-4 sm:px-0 lg:mt-0 flex flex-col justify-center"
        >
          <div className="mb-2 flex items-center gap-2 flex-wrap">
            <span className="text-[#44c2cf] font-semibold tracking-wide uppercase text-xs bg-[#44c2cf]/10 px-3 py-1 rounded-sm border border-[#44c2cf]/20 font-mono">
              {product.category.name}
            </span>
            {product.isTradeIn && (
              <span className="text-amber-400 font-semibold tracking-wide uppercase text-xs bg-amber-500/10 px-3 py-1 rounded-sm border border-amber-500/30 font-mono inline-flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                <RefreshCw className="w-3 h-3" />
                Trade-In Certificado
              </span>
            )}
            {selectedColor && (
              <span className="text-gray-300 font-semibold tracking-wide text-xs bg-[#1a1a1a] px-3 py-1 rounded-sm border border-[#333] font-mono uppercase">
                {selectedColor}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl font-heading uppercase">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 flex-wrap">
            <p className={`text-3xl sm:text-4xl font-bold font-mono ${product.isTradeIn ? 'text-amber-400' : 'text-white'}`}>
              ${displayPrice.toFixed(2)}
            </p>
            {product.compareAtPrice && product.compareAtPrice > displayPrice && (
              <div className="flex items-center gap-2">
                <span className="line-through text-gray-500 text-lg sm:text-xl font-mono">
                  ${product.compareAtPrice.toFixed(2)}
                </span>
                <span className="text-emerald-400 text-xs font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded-sm border border-emerald-500/30">
                  Ahorras ${(product.compareAtPrice - displayPrice).toFixed(2)} MXN
                </span>
              </div>
            )}
          </div>

          {/* Card de Certificación Trade-In */}
          {product.isTradeIn && (
            <div className="mt-6 p-4 rounded-sm border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-[#0a0a0a] to-[#0a0a0a] space-y-3">
              <div className="flex items-center justify-between border-b border-[#262626] pb-2.5">
                <div className="flex items-center gap-2 text-amber-400 font-bold font-heading text-xs uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Inspección & Certificación Trade-In</span>
                </div>
                <Link
                  href="/passport"
                  className="text-[11px] font-mono text-[#44c2cf] hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  Pasaporte NFC
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="bg-[#121212] p-2.5 rounded-sm border border-[#222]">
                  <span className="text-gray-400 block text-[10px] uppercase">Condición Estética</span>
                  <span className="text-white font-bold text-xs">
                    {product.tradeInData?.conditionGrade || '9.5/10 - Como Nuevo'}
                  </span>
                </div>
                <div className="bg-[#121212] p-2.5 rounded-sm border border-[#222]">
                  <span className="text-gray-400 block text-[10px] uppercase">Empaque</span>
                  <span className="text-white font-bold text-xs">
                    {product.tradeInData?.boxCondition === 'original_box' 
                      ? 'Caja Original de Fábrica' 
                      : (product.tradeInData?.boxCondition === 'replacement_box' ? 'Replacement Box Oficial Urbiko' : 'Sin Caja')}
                  </span>
                </div>
              </div>

              {product.tradeInData?.includedAccessories && (
                <div className="text-[11px] font-mono text-gray-300">
                  <span className="text-gray-500">Accesorios: </span>
                  {product.tradeInData.includedAccessories}
                </div>
              )}

              <p className="text-[11px] font-mono text-gray-400 leading-relaxed border-t border-[#1f1f1f] pt-2">
                Este calzado pasó auditoría física y criptográfica con chip NFC en el laboratorio de Urbiko. Garantía 100% libre de réplicas.
              </p>
            </div>
          )}

          {/* Selector de Colorway (si hay más de 1 color) */}
          {availableColors.length > 1 && (
            <div className="mt-7">
              <div className="flex items-center justify-between border-b border-[#222] pb-2">
                <h3 className="text-xs font-mono font-bold text-gray-200 uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-3.5 h-3.5 text-[#44c2cf]" />
                  Color: <span className="text-[#44c2cf]">{selectedColor}</span>
                </h3>
                <span className="text-[11px] font-mono text-gray-400">
                  {availableColors.length} disponibles
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {availableColors.map((c) => {
                  const isSelected = selectedColor.trim().toLowerCase() === c.trim().toLowerCase();
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleColorChange(c)}
                      className={`py-2 px-3 rounded-sm font-mono text-xs uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#44c2cf] text-black border-[#44c2cf] font-bold shadow-[0_0_12px_rgba(68,194,207,0.25)]'
                          : 'bg-[#121212] text-gray-300 border-[#262626] hover:border-[#44c2cf]/50 hover:bg-[#181818]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span>{c}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selector de Tallas (Deduplicadas para el Color Seleccionado) */}
          <div className="mt-7">
            <div className="flex items-center justify-between border-b border-[#222] pb-2">
              <h3 className="text-xs font-mono font-bold text-gray-200 uppercase tracking-wider">
                Talla (US) {selectedColor && <span className="text-gray-400 font-normal">— {selectedColor}</span>}
              </h3>
              {selectedVariant && (
                <span className="text-[11px] font-mono text-[#44c2cf]">
                  Seleccionada: {selectedVariant.sizeUs} US
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {availableSizesForColor.map((variant) => {
                const isOutOfStock = variant.available <= 0;
                const isSelected = selectedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={`
                      py-2.5 rounded-sm font-mono text-center border transition-all text-xs sm:text-sm uppercase
                      ${isSelected ? 'bg-[#44c2cf] text-black border-[#44c2cf] font-bold shadow-[0_0_10px_#44c2cf4d]' :
                        isOutOfStock ? 'bg-black text-gray-700 border-[#222] cursor-not-allowed opacity-50' :
                          'bg-[#121212] text-gray-300 border-[#262626] hover:border-[#44c2cf]/50 hover:bg-[#181818]'}
                    `}
                  >
                    {variant.sizeUs}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Descripción del Producto */}
          <div className="mt-7">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-[#262626] pb-2">
              Descripción
            </h3>
            <div className="mt-3 text-xs sm:text-sm text-gray-400 space-y-3 leading-relaxed font-sans">
              <p>{product.description}</p>
            </div>
          </div>

          {/* Disponibilidad y Cantidad */}
          <div className="mt-6 flex flex-col gap-4">
            {selectedVariant ? (
              <p className={`text-xs font-mono uppercase tracking-wider ${selectedVariant.available > 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                Stock disponible: <span className="font-bold">{selectedVariant.available} unidades</span> ({selectedVariant.colorName} • Talla {selectedVariant.sizeUs} US)
              </p>
            ) : (
              <p className="text-xs font-mono uppercase tracking-wider text-amber-500">
                Selecciona una talla para ver disponibilidad
              </p>
            )}

            {selectedVariant && selectedVariant.available > 0 && (
              <div className="flex items-center gap-4">
                <span className="text-gray-400 text-xs font-mono uppercase">Cantidad:</span>
                <div className="flex items-center bg-[#121212] border border-[#262626] rounded-sm">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="px-3 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-xs font-mono"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono text-white text-xs font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(selectedVariant.available, quantity + 1))}
                    disabled={quantity >= selectedVariant.available}
                    className="px-3 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-xs font-mono"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Botón Añadir al Carrito */}
          <div className="mt-8 flex">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleAddToCart}
              disabled={isPending || !selectedVariantId || (selectedVariant?.available === 0)}
              className="btn-primary w-full sm:max-w-md py-4 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{isPending ? 'Procesando...' : (!selectedVariantId ? 'Elige una talla' : `Añadir ${quantity > 1 ? quantity : ''} al Carrito`)}</span>
            </motion.button>
          </div>
        </motion.div>
      </div>

      {showToast && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          className={`fixed bottom-6 right-6 bg-[#121212] border px-5 py-3.5 rounded-sm shadow-xl z-50 flex items-center gap-3
            ${toastType === 'success' ? 'border-[#44c2cf]/50 shadow-[0_0_15px_#44c2cf26] text-white' : 'border-red-500/50 shadow-red-500/20 text-white'}`}
        >
          <div className={`p-1.5 rounded-sm ${toastType === 'success' ? 'bg-[#44c2cf]/20 text-[#44c2cf]' : 'bg-red-500/20 text-red-500'}`}>
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <p className={`text-xs font-mono font-bold uppercase tracking-wider ${toastType === 'success' ? 'text-[#44c2cf]' : 'text-red-500'}`}>
              {toastType === 'success' ? '¡Añadido con éxito!' : 'No se pudo agregar'}
            </p>
            <p className="text-xs text-gray-400 font-mono mt-0.5">{toastMessage}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
