"use client";

import { useState, useTransition } from "react";
import { Plus, Edit2, Trash2, Package, Tag, Layers, X, Loader2 } from "lucide-react";
import { formatMoney } from "@/utils/format";
import { saveCategory, deleteCategory, saveBrand, deleteBrand } from "@/app/actions/catalog";

export default function CatalogAdminClient({ products, categories, brands }: { products: any[], categories: any[], brands: any[] }) {
  const [activeTab, setActiveTab] = useState<'products' | 'categories' | 'brands'>('products');
  const [isPending, startTransition] = useTransition();

  // Modal States
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ id: "", name: "", slug: "", imagePath: "", isActive: true });

  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [brandForm, setBrandForm] = useState({ id: "", name: "", slug: "", isActive: true });
  
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      
      if (data.success) {
        setCatForm({...catForm, imagePath: data.url});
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

  // CATEGORY HANDLERS
  const openCatModal = (cat?: any) => {
    if (cat) setCatForm({ id: cat.id, name: cat.name, slug: cat.slug, imagePath: cat.imagePath || "", isActive: cat.isActive });
    else setCatForm({ id: "", name: "", slug: "", imagePath: "", isActive: true });
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveCategory(catForm);
      if (res.error) alert(res.error);
      else setIsCatModalOpen(false);
    });
  };

  const handleDeleteCategory = (id: string) => {
    if (!confirm("¿Eliminar esta categoría?")) return;
    startTransition(async () => {
      const res = await deleteCategory(id);
      if (res.error) alert(res.error);
    });
  };

  // BRAND HANDLERS
  const openBrandModal = (brand?: any) => {
    if (brand) setBrandForm({ id: brand.id, name: brand.name, slug: brand.slug, isActive: brand.isActive });
    else setBrandForm({ id: "", name: "", slug: "", isActive: true });
    setIsBrandModalOpen(true);
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveBrand(brandForm);
      if (res.error) alert(res.error);
      else setIsBrandModalOpen(false);
    });
  };

  const handleDeleteBrand = (id: string) => {
    if (!confirm("¿Eliminar esta marca?")) return;
    startTransition(async () => {
      const res = await deleteBrand(id);
      if (res.error) alert(res.error);
    });
  };

  return (
    <>
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden shadow-xl">
        {/* Tabs */}
        <div className="flex border-b border-[#1a1a1a]">
          <button onClick={() => setActiveTab('products')} className={`flex-1 py-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${activeTab === 'products' ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' : 'text-gray-400 hover:text-white hover:bg-[#111]'}`}>
            <Package className="w-4 h-4" /> Productos
          </button>
          <button onClick={() => setActiveTab('categories')} className={`flex-1 py-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${activeTab === 'categories' ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' : 'text-gray-400 hover:text-white hover:bg-[#111]'}`}>
            <Layers className="w-4 h-4" /> Categorías
          </button>
          <button onClick={() => setActiveTab('brands')} className={`flex-1 py-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${activeTab === 'brands' ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' : 'text-gray-400 hover:text-white hover:bg-[#111]'}`}>
            <Tag className="w-4 h-4" /> Marcas
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Listado de Productos</h2>
                <a href="/admin/catalog/products/new" className="btn-primary flex items-center gap-2 text-sm py-2 px-4">
                  <Plus className="w-4 h-4" /> Nuevo Producto
                </a>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="text-xs uppercase bg-[#111] text-gray-300">
                    <tr>
                      <th className="px-6 py-4 rounded-tl-lg">SKU / Nombre</th>
                      <th className="px-6 py-4">Categoría</th>
                      <th className="px-6 py-4">Marca</th>
                      <th className="px-6 py-4">Precio</th>
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4 rounded-tr-lg text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id} className="border-b border-[#1a1a1a] hover:bg-[#111]/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-white">{p.name}</div>
                          <div className="text-xs text-gray-500">{p.sku}</div>
                        </td>
                        <td className="px-6 py-4">{p.categoryName}</td>
                        <td className="px-6 py-4">{p.brandName}</td>
                        <td className="px-6 py-4 font-medium text-white">{formatMoney(p.basePriceCents)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs rounded-full ${p.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                            {p.status === 'active' ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <a href={`/admin/catalog/products/${p.id}`} className="text-blue-400 hover:text-blue-300 p-2 inline-block"><Edit2 className="w-4 h-4" /></a>
                          <button className="text-red-400 hover:text-red-300 p-2"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No hay productos registrados.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Listado de Categorías</h2>
                <button onClick={() => openCatModal()} className="btn-primary flex items-center gap-2 text-sm py-2 px-4">
                  <Plus className="w-4 h-4" /> Nueva Categoría
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="text-xs uppercase bg-[#111] text-gray-300">
                    <tr>
                      <th className="px-6 py-4 rounded-tl-lg">Nombre</th>
                      <th className="px-6 py-4">Slug</th>
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4 rounded-tr-lg text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id} className="border-b border-[#1a1a1a] hover:bg-[#111]/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{c.name}</td>
                        <td className="px-6 py-4">{c.slug}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs rounded-full ${c.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                            {c.isActive ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => openCatModal(c)} className="text-blue-400 hover:text-blue-300 p-2"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteCategory(c.id)} disabled={isPending} className="text-red-400 hover:text-red-300 p-2 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BRANDS TAB */}
          {activeTab === 'brands' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Listado de Marcas</h2>
                <button onClick={() => openBrandModal()} className="btn-primary flex items-center gap-2 text-sm py-2 px-4">
                  <Plus className="w-4 h-4" /> Nueva Marca
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="text-xs uppercase bg-[#111] text-gray-300">
                    <tr>
                      <th className="px-6 py-4 rounded-tl-lg">Nombre</th>
                      <th className="px-6 py-4">Slug</th>
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4 rounded-tr-lg text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {brands.map((b) => (
                      <tr key={b.id} className="border-b border-[#1a1a1a] hover:bg-[#111]/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{b.name}</td>
                        <td className="px-6 py-4">{b.slug}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs rounded-full ${b.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                            {b.isActive ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => openBrandModal(b)} className="text-blue-400 hover:text-blue-300 p-2"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteBrand(b.id)} disabled={isPending} className="text-red-400 hover:text-red-300 p-2 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CATEGORY MODAL */}
      {isCatModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#111] border border-[#222] rounded-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">{catForm.id ? "Editar Categoría" : "Nueva Categoría"}</h3>
              <button onClick={() => setIsCatModalOpen(false)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Nombre</label>
                <input required type="text" value={catForm.name} onChange={e => setCatForm({...catForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-')})} className="w-full bg-[#0a0a0a] border border-[#333] rounded p-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Slug (URL)</label>
                <input required type="text" value={catForm.slug} onChange={e => setCatForm({...catForm, slug: e.target.value})} className="w-full bg-[#0a0a0a] border border-[#333] rounded p-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Imagen (URL o subir local)</label>
                <div className="flex gap-2">
                  <label className="bg-[#222] hover:bg-[#333] border border-[#444] rounded px-4 py-2 flex items-center justify-center cursor-pointer transition-colors text-sm text-gray-300">
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Subir'}
                    <input type="file" accept="image/*" className="hidden" disabled={isUploading} onChange={handleFileUpload} />
                  </label>
                  <input type="text" value={catForm.imagePath} onChange={e => setCatForm({...catForm, imagePath: e.target.value})} placeholder="/images/categories/example.jpg" className="flex-1 bg-[#0a0a0a] border border-[#333] rounded p-2 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={catForm.isActive} onChange={e => setCatForm({...catForm, isActive: e.target.checked})} id="catActive" className="w-4 h-4 bg-[#0a0a0a] border-[#333] rounded text-[#44c2cf] focus:ring-[#44c2cf]" />
                <label htmlFor="catActive" className="text-sm text-gray-400">Activa</label>
              </div>
              <button type="submit" disabled={isPending} className="w-full btn-primary py-2 flex items-center justify-center gap-2">
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />} Guardar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BRAND MODAL */}
      {isBrandModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#111] border border-[#222] rounded-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">{brandForm.id ? "Editar Marca" : "Nueva Marca"}</h3>
              <button onClick={() => setIsBrandModalOpen(false)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveBrand} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Nombre</label>
                <input required type="text" value={brandForm.name} onChange={e => setBrandForm({...brandForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-')})} className="w-full bg-[#0a0a0a] border border-[#333] rounded p-2 text-white" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Slug (URL)</label>
                <input required type="text" value={brandForm.slug} onChange={e => setBrandForm({...brandForm, slug: e.target.value})} className="w-full bg-[#0a0a0a] border border-[#333] rounded p-2 text-white" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={brandForm.isActive} onChange={e => setBrandForm({...brandForm, isActive: e.target.checked})} id="brandActive" className="w-4 h-4 bg-[#0a0a0a] border-[#333] rounded text-[#44c2cf] focus:ring-[#44c2cf]" />
                <label htmlFor="brandActive" className="text-sm text-gray-400">Activa</label>
              </div>
              <button type="submit" disabled={isPending} className="w-full btn-primary py-2 flex items-center justify-center gap-2">
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />} Guardar
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
