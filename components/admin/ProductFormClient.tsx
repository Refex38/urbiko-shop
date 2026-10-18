"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Save, Loader2, ImagePlus, X, Star, Palette, Layers, AlertCircle, Check, RefreshCw, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveProduct } from "@/app/actions/catalog-products";

export default function ProductFormClient({ 
  product, 
  images: initialImages, 
  variants: initialVariants = [], 
  categories, 
  brands 
}: { 
  product: any; 
  images: any[]; 
  variants?: any[]; 
  categories: any[]; 
  brands: any[]; 
}) {
  const router = useRouter();
  const isNew = !product;
  const [isPending, startTransition] = useTransition();

  const [isTradeIn, setIsTradeIn] = useState<boolean>(Boolean(product?.isTradeIn));
  const [compareAtPrice, setCompareAtPrice] = useState<string>(
    product?.compareAtPriceCents ? (product.compareAtPriceCents / 100).toString() : ""
  );
  const [tradeInData, setTradeInData] = useState({
    conditionGrade: product?.tradeInData?.conditionGrade || "9.5/10 - Como Nuevo",
    boxCondition: product?.tradeInData?.boxCondition || "original_box",
    includedAccessories: product?.tradeInData?.includedAccessories || "Agujetas originales, Pasaporte Digital NFC",
    verifiedEpc: product?.tradeInData?.verifiedEpc || "",
    serialNumber: product?.tradeInData?.serialNumber || ""
  });

  const [form, setForm] = useState({
    id: product?.id || "",
    name: product?.name || "",
    slug: product?.slug || "",
    styleCode: product?.styleCode || "",
    description: product?.description || "",
    basePrice: product ? (product.basePriceCents / 100).toString() : "",
    categoryId: product?.categoryId || "",
    brandId: product?.brandId || "",
    status: product?.status || "active",
    isFeatured: product?.isFeatured || false,
  });

  const [images, setImages] = useState<{ url: string; isPrimary: boolean; colorName?: string }[]>(
    initialImages.map(img => ({ 
      url: img.storagePath, 
      isPrimary: img.isPrimary,
      colorName: img.colorName || ""
    }))
  );
  const [newImageUrl, setNewImageUrl] = useState("");
  const [selectedColorForNewImage, setSelectedColorForNewImage] = useState<string>("");
  const [activeGalleryTab, setActiveGalleryTab] = useState<string>("ALL");
  const [isUploading, setIsUploading] = useState(false);

  const [variants, setVariants] = useState<{ id?: string; sku: string; sizeUs: string; colorName: string; price: string }[]>(
    initialVariants.map(v => ({ 
      id: v.id, 
      sku: v.sku, 
      sizeUs: v.sizeUs, 
      colorName: v.colorName || "", 
      price: v.priceCents ? (v.priceCents / 100).toString() : "" 
    }))
  );

  // Extract unique colors defined in variants
  const uniqueColors = Array.from(new Set(variants.map(v => v.colorName?.trim()).filter(Boolean)));

  const handleAddVariant = () => {
    // Default to the latest entered color if available
    const lastColor = variants.length > 0 ? variants[variants.length - 1].colorName : "";
    setVariants([...variants, { sku: "", sizeUs: "", colorName: lastColor, price: "" }]);
  };

  const handleRemoveVariant = (index: number) => {
    const newVariants = [...variants];
    newVariants.splice(index, 1);
    setVariants(newVariants);
  };

  const handleUpdateVariant = (index: number, field: string, value: string) => {
    const newVariants = [...variants];
    (newVariants[index] as any)[field] = value;
    setVariants(newVariants);
  };

  // Validation helpers for duplicate prevention
  const isDuplicateVariant = (index: number) => {
    const v = variants[index];
    const color = v.colorName?.trim().toLowerCase();
    const size = String(v.sizeUs || "").trim();
    if (!color || !size) return false;
    return variants.some((other, idx) => 
      idx !== index && 
      other.colorName?.trim().toLowerCase() === color && 
      String(other.sizeUs || "").trim() === size
    );
  };

  const isDuplicateSku = (index: number) => {
    const sku = variants[index].sku?.trim().toUpperCase();
    if (!sku) return false;
    return variants.some((other, idx) => idx !== index && other.sku?.trim().toUpperCase() === sku);
  };

  const hasAnyDuplicateVariants = variants.some((_, i) => isDuplicateVariant(i) || isDuplicateSku(i));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (images.length >= 20) {
      alert("Solo puedes agregar hasta 20 imágenes por producto.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        const isFirst = images.length === 0;
        const colorToAssign = selectedColorForNewImage || (activeGalleryTab !== "ALL" ? activeGalleryTab : "");
        setImages([...images, { url: data.url, isPrimary: isFirst, colorName: colorToAssign }]);
      } else {
        alert("Error al subir imagen: " + data.error);
      }
    } catch (error) {
      console.error(error);
      alert("Error al subir imagen.");
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleAddImage = () => {
    if (!newImageUrl) return;
    if (images.length >= 20) {
      alert("Solo puedes agregar hasta 20 imágenes por producto.");
      return;
    }
    const isFirst = images.length === 0;
    const colorToAssign = selectedColorForNewImage || (activeGalleryTab !== "ALL" ? activeGalleryTab : "");
    setImages([...images, { url: newImageUrl, isPrimary: isFirst, colorName: colorToAssign }]);
    setNewImageUrl("");
  };

  const handleRemoveImage = (index: number) => {
    const newImages = [...images];
    const removed = newImages.splice(index, 1)[0];
    if (removed.isPrimary && newImages.length > 0) {
      newImages[0].isPrimary = true;
    }
    setImages(newImages);
  };

  const handleSetPrimary = (index: number) => {
    const newImages = images.map((img, i) => ({
      ...img,
      isPrimary: i === index
    }));
    setImages(newImages);
  };

  const handleUpdateImageColor = (index: number, colorName: string) => {
    const newImages = [...images];
    newImages[index].colorName = colorName;
    setImages(newImages);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.categoryId || !form.brandId) {
      alert("Debes seleccionar una categoría y una marca.");
      return;
    }
    if (images.length === 0) {
      alert("Debes agregar al menos 1 imagen.");
      return;
    }

    // Validar variantes duplicadas antes de enviar
    for (let i = 0; i < variants.length; i++) {
      if (isDuplicateVariant(i)) {
        alert(`La variante #${i + 1} (${variants[i].colorName} - Talla ${variants[i].sizeUs} US) está duplicada. No se permite repetir la misma combinación de color y talla.`);
        return;
      }
      if (isDuplicateSku(i)) {
        alert(`El SKU "${variants[i].sku}" en la variante #${i + 1} está repetido en más de una variante.`);
        return;
      }
    }

    startTransition(async () => {
      const res = await saveProduct({ 
        ...form, 
        compareAtPrice,
        isTradeIn,
        tradeInData: isTradeIn ? tradeInData : null,
        images, 
        variants 
      });
      if (res.error) alert(res.error);
      else router.push("/admin/catalog");
    });
  };

  // Filter images shown in gallery according to active tab
  const filteredImages = images.filter(img => {
    if (activeGalleryTab === "ALL") return true;
    return img.colorName?.trim().toLowerCase() === activeGalleryTab.trim().toLowerCase();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Link href="/admin/catalog" className="inline-flex items-center text-xs font-mono uppercase tracking-wider text-gray-400 hover:text-[#44c2cf] mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver al catálogo
      </Link>

      {/* 1. Información General */}
      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white border-b border-[#262626] pb-4">
          Información General
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Nombre del Producto</label>
            <input required type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Slug (URL)</label>
            <input required type="text" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">SKU Base</label>
            <input required type="text" value={form.styleCode} onChange={e => setForm({ ...form, styleCode: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Precio de Venta ($)</label>
            <input required type="number" min="0" step="0.01" value={form.basePrice} onChange={e => setForm({ ...form, basePrice: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Categoría</label>
            <select required value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none">
              <option value="">Selecciona una categoría</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Marca</label>
            <select required value={form.brandId} onChange={e => setForm({ ...form, brandId: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none">
              <option value="">Selecciona una marca</option>
              {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Descripción</label>
            <textarea required rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none leading-relaxed"></textarea>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Estado</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 sm:p-3 text-white text-xs font-mono outline-none mb-4">
              <option value="active">Activo (Visible)</option>
              <option value="draft">Borrador (Oculto)</option>
              <option value="archived">Archivado</option>
            </select>

            <label className="flex items-center gap-2 mt-2 cursor-pointer">
              <input type="checkbox" checked={form.isFeatured} onChange={e => setForm({ ...form, isFeatured: e.target.checked })} className="w-4 h-4 bg-[#0a0a0a] border-[#333] rounded-sm text-[#44c2cf] focus:ring-[#44c2cf]" />
              <span className="text-xs font-mono uppercase text-white font-medium">Producto Destacado</span>
            </label>
            <p className="text-[11px] text-gray-500 font-mono mt-1">Aparecerá en el carrusel de la página de inicio.</p>
          </div>
        </div>
      </div>

      {/* 2. Modalidad de Venta & Trade-In Certificado */}
      <div className={`card-urbiko rounded-sm p-4 sm:p-6 space-y-5 border transition-all ${
        isTradeIn ? 'border-amber-500/50 bg-gradient-to-b from-amber-500/5 to-transparent' : 'border-[#262626]'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <RefreshCw className={`w-4 h-4 ${isTradeIn ? 'text-amber-400' : 'text-gray-400'}`} />
              <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white">
                Modalidad de Venta & Trade-In
              </h2>
              {isTradeIn && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-sm bg-amber-500/10 border border-amber-500/40 text-amber-400 font-bold uppercase">
                  Trade-In Certificado
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-gray-400 mt-1">
              Define si este producto es venta regular de retail (nuevo sellado) o calzado reacondicionado/recomprado vía Trade-In.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#0a0a0a] p-1 rounded-sm border border-[#333]">
            <button
              type="button"
              onClick={() => setIsTradeIn(false)}
              className={`px-3 py-1.5 text-xs font-mono rounded-sm transition-all uppercase tracking-wider ${
                !isTradeIn 
                  ? 'bg-[#44c2cf] text-black font-bold shadow-[0_0_10px_rgba(68,194,207,0.3)]' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Nuevo Sellado
            </button>
            <button
              type="button"
              onClick={() => setIsTradeIn(true)}
              className={`px-3 py-1.5 text-xs font-mono rounded-sm transition-all uppercase tracking-wider flex items-center gap-1.5 ${
                isTradeIn 
                  ? 'bg-amber-500 text-black font-bold shadow-[0_0_10px_rgba(245,158,11,0.3)]' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              Trade-In
            </button>
          </div>
        </div>

        {isTradeIn && (
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-amber-500/10 border-l-2 border-amber-500 rounded-sm text-xs font-mono text-amber-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 flex-shrink-0 text-amber-400" />
              <span>
                Este producto se catalogará con la insignia oficial <strong>TRADE-IN CERTIFICADO</strong> y contará con certificación de autenticidad NFC.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">
                  Calificación Estética (Condición)
                </label>
                <select
                  value={tradeInData.conditionGrade}
                  onChange={e => setTradeInData({ ...tradeInData, conditionGrade: e.target.value })}
                  className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-amber-400 rounded-sm p-2.5 text-white text-xs font-mono outline-none"
                >
                  <option value="10/10 - Como Nuevo (Deadstock)">10/10 - Como Nuevo (Deadstock / Impecable)</option>
                  <option value="9.5/10 - Casi Impecable">9.5/10 - Casi Impecable (1-2 usos cuidadosos)</option>
                  <option value="9.0/10 - Muy Buen Estado">9.0/10 - Muy Buen Estado (Uso ligero en suela)</option>
                  <option value="8.5/10 - Buen Estado">8.5/10 - Buen Estado (Desgaste natural cosmético)</option>
                  <option value="8.0/10 - Usado con Detalles">8.0/10 - Usado con Detalles (Buen estado estructural)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">
                  Estado del Empaque / Caja
                </label>
                <select
                  value={tradeInData.boxCondition}
                  onChange={e => setTradeInData({ ...tradeInData, boxCondition: e.target.value })}
                  className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-amber-400 rounded-sm p-2.5 text-white text-xs font-mono outline-none"
                >
                  <option value="original_box">Caja Original de Fábrica</option>
                  <option value="replacement_box">Replacement Box Oficial Urbiko</option>
                  <option value="no_box">Sin Caja / Solo Calzado y Accesorios</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">
                  Accesorios Incluidos
                </label>
                <input
                  type="text"
                  value={tradeInData.includedAccessories}
                  onChange={e => setTradeInData({ ...tradeInData, includedAccessories: e.target.value })}
                  placeholder="Ej: Agujetas extra, Tag original, Pasaporte NFC"
                  className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-amber-400 rounded-sm p-2.5 text-white text-xs font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">
                  Precio Retail Original de Referencia ($) (Opcional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={compareAtPrice}
                  onChange={e => setCompareAtPrice(e.target.value)}
                  placeholder="Ej: 3899.00 (Muestra precio de lista tachado)"
                  className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-amber-400 rounded-sm p-2.5 text-white text-xs font-mono outline-none"
                />
              </div>

              {tradeInData.verifiedEpc && (
                <div className="md:col-span-2 p-3 bg-[#121212] border border-[#333] rounded-sm flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-400">Chip NFC / EPC de Mostrador Verificado:</span>
                  <span className="text-[#44c2cf] font-bold tracking-wider">{tradeInData.verifiedEpc}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Variantes (Tallas y Colores) con Validación Antiduplicados */}
      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <div className="border-b border-[#262626] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white">
              Variantes (Tallas y Colores)
            </h2>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Cada variante define un SKU, talla y color específico. No se permite repetir la misma talla en el mismo color.
            </p>
          </div>
          <span className="font-mono text-xs text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-sm border border-[#44c2cf]/20 self-start sm:self-auto">
            {variants.length} {variants.length === 1 ? 'Variante' : 'Variantes'}
          </span>
        </div>

        {hasAnyDuplicateVariants && (
          <div className="p-3 bg-red-950/30 border border-red-500/50 rounded-sm text-xs font-mono text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase block mb-0.5">Inconsistencia en variantes detectada</span>
              <span>Existen variantes con la misma combinación de talla y color, o con SKUs repetidos. Corrige los valores marcados en rojo antes de guardar.</span>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {variants.map((v, index) => {
            const isDupVar = isDuplicateVariant(index);
            const isDupSku = isDuplicateSku(index);
            const hasError = isDupVar || isDupSku;

            return (
              <div 
                key={index} 
                className={`flex flex-col sm:flex-row gap-3 sm:items-end p-4 rounded-sm border transition-all ${
                  hasError 
                    ? 'bg-red-950/20 border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.1)]' 
                    : 'bg-[#0a0a0a] border-[#262626]'
                }`}
              >
                <div className="flex-1">
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    SKU {isDupSku && <span className="text-red-400 font-bold">(Duplicado)</span>}
                  </label>
                  <input 
                    required 
                    type="text" 
                    value={v.sku} 
                    onChange={e => handleUpdateVariant(index, 'sku', e.target.value)} 
                    className={`w-full bg-[#121212] border rounded-sm p-2 text-xs font-mono text-white outline-none ${
                      isDupSku ? 'border-red-500 focus:border-red-400' : 'border-[#333] focus:border-[#44c2cf]'
                    }`}
                    placeholder="EJ: 123-US9" 
                  />
                </div>

                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Talla (US)</label>
                  <input 
                    required 
                    type="number" 
                    step="0.5" 
                    value={v.sizeUs} 
                    onChange={e => handleUpdateVariant(index, 'sizeUs', e.target.value)} 
                    className={`w-full bg-[#121212] border rounded-sm p-2 text-xs font-mono text-white outline-none ${
                      isDupVar ? 'border-red-500 focus:border-red-400' : 'border-[#333] focus:border-[#44c2cf]'
                    }`}
                  />
                </div>

                <div className="flex-1">
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Color {isDupVar && <span className="text-red-400 font-bold">(Talla y Color ya existen)</span>}
                  </label>
                  <input 
                    required 
                    type="text" 
                    value={v.colorName} 
                    onChange={e => handleUpdateVariant(index, 'colorName', e.target.value)} 
                    className={`w-full bg-[#121212] border rounded-sm p-2 text-xs font-mono text-white outline-none ${
                      isDupVar ? 'border-red-500 focus:border-red-400' : 'border-[#333] focus:border-[#44c2cf]'
                    }`}
                    placeholder="Ej: Black/White" 
                  />
                  {uniqueColors.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                      <span className="text-[10px] font-mono text-gray-500">Usar color:</span>
                      {uniqueColors.map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleUpdateVariant(index, 'colorName', c)}
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border transition-colors ${
                            v.colorName === c 
                              ? 'bg-[#44c2cf]/20 border-[#44c2cf] text-[#44c2cf]' 
                              : 'bg-[#161616] hover:bg-[#222] border-[#333] text-gray-400 hover:text-white'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Precio (Opcional)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={v.price} 
                    onChange={e => handleUpdateVariant(index, 'price', e.target.value)} 
                    className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-xs font-mono text-white outline-none" 
                    placeholder="Base" 
                  />
                </div>

                <div className="flex justify-end sm:justify-start">
                  <button 
                    type="button" 
                    onClick={() => handleRemoveVariant(index)} 
                    className="bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-sm transition-colors mb-0.5"
                    title="Eliminar variante"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <button 
            type="button" 
            onClick={handleAddVariant} 
            className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#44c2cf]/40 rounded-sm px-4 py-2.5 flex items-center justify-center w-full transition-colors text-xs font-mono uppercase tracking-wider text-gray-300"
          >
            + Agregar Variante
          </button>
        </div>
      </div>

      {/* 3. Galería de Imágenes por Colorway */}
      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <div className="border-b border-[#262626] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#44c2cf]" />
              Galería de Imágenes por Colorway
            </h2>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Asigna fotos a un color específico para que al cambiar de color en la tienda se muestren sus imágenes correspondientes.
            </p>
          </div>
          <span className="text-xs font-mono text-[#44c2cf] self-start sm:self-auto font-bold">
            {images.length} / 20 imágenes
          </span>
        </div>

        {/* Pestañas de filtrado de galería */}
        {uniqueColors.length > 0 && (
          <div className="flex items-center gap-1.5 p-1 bg-[#0a0a0a] border border-[#262626] rounded-sm overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveGalleryTab("ALL")}
              className={`py-1.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap ${
                activeGalleryTab === "ALL"
                  ? 'bg-[#44c2cf] text-black font-bold'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Todas ({images.length})
            </button>
            {uniqueColors.map(c => {
              const count = images.filter(img => img.colorName?.trim().toLowerCase() === c.trim().toLowerCase()).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveGalleryTab(c)}
                  className={`py-1.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap ${
                    activeGalleryTab === c
                      ? 'bg-[#44c2cf] text-black font-bold'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Color: {c} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Barra de carga de imágenes */}
        <div className="bg-[#0c0c0c] p-3.5 rounded-sm border border-[#222] space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="w-full sm:w-56 shrink-0">
              <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">Asignar a Color</label>
              <select
                value={selectedColorForNewImage || (activeGalleryTab !== "ALL" ? activeGalleryTab : "")}
                onChange={e => setSelectedColorForNewImage(e.target.value)}
                className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-white text-xs font-mono outline-none"
              >
                <option value="">General / Principal (Sin color)</option>
                {uniqueColors.map(c => (
                  <option key={c} value={c}>Color: {c}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 flex gap-2 items-end">
              <label className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] rounded-sm px-4 py-2 flex items-center justify-center cursor-pointer transition-colors text-xs font-mono uppercase tracking-wider text-gray-300 shrink-0">
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                <span>Subir archivo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={images.length >= 20 || isUploading}
                  onChange={handleFileUpload}
                />
              </label>

              <input
                type="text"
                value={newImageUrl}
                onChange={e => setNewImageUrl(e.target.value)}
                placeholder="O pega URL de imagen..."
                className="flex-1 bg-[#121212] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2 text-white text-xs font-mono outline-none"
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddImage(); } }}
              />

              <button 
                type="button" 
                onClick={handleAddImage} 
                disabled={images.length >= 20 || !newImageUrl} 
                className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#44c2cf] rounded-sm px-3.5 py-2 flex items-center justify-center transition-colors disabled:opacity-40 text-gray-300"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Grilla de Imágenes */}
        {filteredImages.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 mt-6">
            {filteredImages.map((img) => {
              const originalIndex = images.indexOf(img);
              return (
                <div 
                  key={originalIndex} 
                  className={`relative group rounded-sm border overflow-hidden flex flex-col bg-[#070707] ${
                    img.isPrimary ? 'border-[#44c2cf] shadow-[0_0_12px_rgba(68,194,207,0.2)]' : 'border-[#262626]'
                  }`}
                >
                  <div className="aspect-square relative overflow-hidden bg-[#0d0d0d]">
                    <img 
                      src={img.url.startsWith('/') ? img.url : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.url}`} 
                      alt="Preview" 
                      className="w-full h-full object-cover" 
                    />

                    <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center gap-1.5 p-2">
                      {!img.isPrimary && (
                        <button 
                          type="button" 
                          onClick={() => handleSetPrimary(originalIndex)} 
                          className="bg-[#44c2cf] text-black text-[10px] font-mono font-bold uppercase py-1 px-2.5 rounded-sm flex items-center gap-1 w-full justify-center"
                        >
                          <Star className="w-3 h-3 fill-current" /> Principal
                        </button>
                      )}
                      <button 
                        type="button" 
                        onClick={() => handleRemoveImage(originalIndex)} 
                        className="bg-red-500 text-white text-[10px] font-mono font-bold uppercase py-1 px-2.5 rounded-sm flex items-center gap-1 w-full justify-center"
                      >
                        <X className="w-3 h-3" /> Quitar
                      </button>
                    </div>

                    {img.isPrimary && (
                      <div className="absolute top-1.5 left-1.5 bg-[#44c2cf] text-black text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-sm uppercase flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-current" /> Portada
                      </div>
                    )}
                  </div>

                  {/* Selector de color asignado a la foto */}
                  <div className="p-2 border-t border-[#1f1f1f] bg-[#0c0c0c]">
                    <select
                      value={img.colorName || ""}
                      onChange={e => handleUpdateImageColor(originalIndex, e.target.value)}
                      className="w-full bg-[#050505] border border-[#2a2a2a] text-[10px] font-mono text-gray-300 rounded-sm px-1.5 py-1 focus:border-[#44c2cf] outline-none truncate"
                    >
                      <option value="">General / Todos</option>
                      {uniqueColors.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="border border-dashed border-[#262626] rounded-sm p-8 sm:p-12 text-center text-gray-500 font-mono text-xs">
            {images.length === 0 
              ? "Aún no has agregado imágenes a este producto." 
              : `No hay imágenes asignadas para el filtro "${activeGalleryTab}". Puedes asignar imágenes a este color con el selector inferior de cada foto.`}
          </div>
        )}
      </div>

      {/* 4. Guardar Producto */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <span className="text-xs font-mono text-gray-500">
          Asegúrate de que cada variante tenga su SKU, talla y color correctos antes de publicar.
        </span>

        <button 
          type="submit" 
          disabled={isPending || hasAnyDuplicateVariants} 
          className="w-full sm:w-auto btn-primary py-3 px-8 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold disabled:opacity-50"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Guardar Producto
        </button>
      </div>
    </form>
  );
}
