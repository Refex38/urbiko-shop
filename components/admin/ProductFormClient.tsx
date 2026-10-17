"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Save, Loader2, ImagePlus, X, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveProduct } from "@/app/actions/catalog-products";

export default function ProductFormClient({ product, images: initialImages, variants: initialVariants = [], categories, brands }: { product: any, images: any[], variants?: any[], categories: any[], brands: any[] }) {
  const router = useRouter();
  const isNew = !product;
  const [isPending, startTransition] = useTransition();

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

  const [images, setImages] = useState<{ url: string, isPrimary: boolean }[]>(
    initialImages.map(img => ({ url: img.storagePath, isPrimary: img.isPrimary }))
  );
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const [variants, setVariants] = useState<{ id?: string, sku: string, sizeUs: string, colorName: string, price: string }[]>(
    initialVariants.map(v => ({ id: v.id, sku: v.sku, sizeUs: v.sizeUs, colorName: v.colorName || "", price: v.priceCents ? (v.priceCents / 100).toString() : "" }))
  );

  const handleAddVariant = () => {
    setVariants([...variants, { sku: "", sizeUs: "", colorName: "", price: "" }]);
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (images.length >= 5) {
      alert("Solo puedes agregar hasta 5 imágenes por producto.");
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
        setImages([...images, { url: data.url, isPrimary: isFirst }]);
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
    if (images.length >= 5) {
      alert("Solo puedes agregar hasta 5 imágenes por producto.");
      return;
    }
    const isFirst = images.length === 0;
    setImages([...images, { url: newImageUrl, isPrimary: isFirst }]);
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

    startTransition(async () => {
      const res = await saveProduct({ ...form, images, variants });
      if (res.error) alert(res.error);
      else router.push("/admin/catalog");
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Link href="/admin/catalog" className="inline-flex items-center text-xs font-mono uppercase tracking-wider text-gray-400 hover:text-[#44c2cf] mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver al catálogo
      </Link>

      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white border-b border-[#262626] pb-4">Información General</h2>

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
            <label className="block text-xs font-mono uppercase text-gray-400 mb-1.5">Precio Base ($)</label>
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

      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white border-b border-[#262626] pb-4 flex justify-between items-center">
          Variantes (Tallas y Colores)
        </h2>

        <div className="space-y-4">
          {variants.map((v, index) => (
            <div key={index} className="flex flex-col sm:flex-row gap-3 sm:items-end bg-[#0a0a0a] p-4 rounded-sm border border-[#262626]">
              <div className="flex-1">
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">SKU</label>
                <input required type="text" value={v.sku} onChange={e => handleUpdateVariant(index, 'sku', e.target.value)} className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-xs font-mono text-white outline-none" placeholder="EJ: 123-US9" />
              </div>
              <div className="w-full sm:w-24">
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Talla (US)</label>
                <input required type="number" step="0.5" value={v.sizeUs} onChange={e => handleUpdateVariant(index, 'sizeUs', e.target.value)} className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-xs font-mono text-white outline-none" />
              </div>
              <div className="flex-1">
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Color</label>
                <input required type="text" value={v.colorName} onChange={e => handleUpdateVariant(index, 'colorName', e.target.value)} className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-xs font-mono text-white outline-none" placeholder="Ej: Black/White" />
              </div>
              <div className="w-full sm:w-28">
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Precio (Opcional)</label>
                <input type="number" step="0.01" value={v.price} onChange={e => handleUpdateVariant(index, 'price', e.target.value)} className="w-full bg-[#121212] border border-[#333] focus:border-[#44c2cf] rounded-sm p-2 text-xs font-mono text-white outline-none" placeholder="Base" />
              </div>
              <div className="flex justify-end sm:justify-start">
                <button type="button" onClick={() => handleRemoveVariant(index)} className="bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white p-2 rounded-sm transition-colors mb-0.5">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={handleAddVariant} className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] rounded-sm px-4 py-2.5 flex items-center justify-center w-full transition-colors text-xs font-mono uppercase tracking-wider text-gray-300">
            + Agregar Variante
          </button>
        </div>
      </div>

      <div className="card-urbiko rounded-sm p-4 sm:p-6 space-y-6">
        <h2 className="text-base font-bold font-heading uppercase tracking-wider text-white border-b border-[#262626] pb-4 flex justify-between items-center">
          Galería de Imágenes <span className="text-xs font-mono text-[#44c2cf]">{images.length} / 5</span>
        </h2>

        <div className="flex flex-col sm:flex-row gap-2">
          <label className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] rounded-sm px-4 py-2.5 flex items-center justify-center cursor-pointer transition-colors text-xs font-mono uppercase tracking-wider text-gray-300">
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            <span>Subir desde PC</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={images.length >= 5 || isUploading}
              onChange={handleFileUpload}
            />
          </label>
          <input
            type="text"
            value={newImageUrl}
            onChange={e => setNewImageUrl(e.target.value)}
            placeholder="O pega una URL..."
            className="flex-1 bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 text-white text-xs font-mono outline-none"
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddImage(); } }}
          />
          <button type="button" onClick={handleAddImage} disabled={images.length >= 5} className="bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] rounded-sm px-4 py-2.5 flex items-center justify-center transition-colors disabled:opacity-50 text-gray-300">
            <ImagePlus className="w-4 h-4" />
          </button>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 mt-6">
            {images.map((img, i) => (
              <div key={i} className={`relative group aspect-square rounded-sm border overflow-hidden ${img.isPrimary ? 'border-[#44c2cf]' : 'border-[#262626]'}`}>
                <img src={img.url.startsWith('/') ? img.url : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${img.url}`} alt="Preview" className="w-full h-full object-cover" />

                <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center gap-2 p-2">
                  {!img.isPrimary && (
                    <button type="button" onClick={() => handleSetPrimary(i)} className="bg-[#44c2cf] text-black text-[10px] font-mono font-bold uppercase py-1 px-2.5 rounded-sm flex items-center gap-1 w-full justify-center">
                      <Star className="w-3 h-3 fill-current" /> Principal
                    </button>
                  )}
                  <button type="button" onClick={() => handleRemoveImage(i)} className="bg-red-500 text-white text-[10px] font-mono font-bold uppercase py-1 px-2.5 rounded-sm flex items-center gap-1 w-full justify-center">
                    <X className="w-3 h-3" /> Quitar
                  </button>
                </div>

                {img.isPrimary && (
                  <div className="absolute top-1.5 left-1.5 bg-[#44c2cf] text-black text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-sm uppercase flex items-center gap-1">
                    <Star className="w-2.5 h-2.5 fill-current" /> Principal
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {images.length === 0 && (
          <div className="border border-dashed border-[#262626] rounded-sm p-8 sm:p-12 text-center text-gray-500 font-mono text-xs">
            Aún no has agregado imágenes a este producto.
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={isPending} className="w-full sm:w-auto btn-primary py-3 px-8 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold">
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Guardar Producto
        </button>
      </div>
    </form>
  );
}
