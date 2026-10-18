"use client";

import { useState, useTransition, useMemo } from "react";
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Package, 
  Tag, 
  Layers, 
  X, 
  Loader2, 
  Search, 
  Filter, 
  ArrowUpDown,
  RefreshCw,
  Sparkles
} from "lucide-react";
import { formatMoney } from "@/utils/format";
import { saveCategory, deleteCategory, saveBrand, deleteBrand, deleteProduct } from "@/app/actions/catalog";
import TablePagination from "./TablePagination";

export default function CatalogAdminClient({ 
  products, 
  categories, 
  brands 
}: { 
  products: any[], 
  categories: any[], 
  brands: any[] 
}) {
  const [activeTab, setActiveTab] = useState<'products' | 'categories' | 'brands'>('products');
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // --- Products filters & pagination state ---
  const [productSearch, setProductSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [productSort, setProductSort] = useState("name-asc");
  const [productPage, setProductPage] = useState(1);
  const [productPageSize, setProductPageSize] = useState(10);

  const tradeInCount = useMemo(() => {
    return products.filter((p) => p.metaTitle?.toUpperCase() === 'TRADE_IN' || (Boolean(p.metaDescription) && p.metaDescription.includes('conditionGrade'))).length;
  }, [products]);

  // --- Categories filters & pagination state ---
  const [catSearch, setCatSearch] = useState("");
  const [catPage, setCatPage] = useState(1);
  const [catPageSize, setCatPageSize] = useState(10);

  // --- Brands filters & pagination state ---
  const [brandSearch, setBrandSearch] = useState("");
  const [brandPage, setBrandPage] = useState(1);
  const [brandPageSize, setBrandPageSize] = useState(10);

  // Modals state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ id: "", name: "", slug: "", imagePath: "", isActive: true });

  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [brandForm, setBrandForm] = useState({ id: "", name: "", slug: "", isActive: true });

  const [isUploading, setIsUploading] = useState(false);

  // --- Filtered and sorted products ---
  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      const search = productSearch.toLowerCase().trim();
      const matchSearch = 
        !search ||
        p.name?.toLowerCase().includes(search) ||
        p.sku?.toLowerCase().includes(search) ||
        p.categoryName?.toLowerCase().includes(search) ||
        p.brandName?.toLowerCase().includes(search);

      const matchCategory = selectedCategory === "all" || p.categoryId === selectedCategory;
      const matchBrand = selectedBrand === "all" || p.brandId === selectedBrand;
      
      let matchStatus = true;
      if (selectedStatus === "active") matchStatus = p.status === "active";
      else if (selectedStatus === "inactive") matchStatus = p.status === "inactive" || p.status === "archived";
      else if (selectedStatus === "tradein") {
        matchStatus = p.metaTitle?.toUpperCase() === "TRADE_IN" || (Boolean(p.metaDescription) && p.metaDescription.includes("conditionGrade"));
      }

      return matchSearch && matchCategory && matchBrand && matchStatus;
    });

    result.sort((a, b) => {
      if (productSort === "name-asc") return (a.name || "").localeCompare(b.name || "");
      if (productSort === "name-desc") return (b.name || "").localeCompare(a.name || "");
      if (productSort === "price-asc") return a.basePriceCents - b.basePriceCents;
      if (productSort === "price-desc") return b.basePriceCents - a.basePriceCents;
      if (productSort === "sku") return (a.sku || "").localeCompare(b.sku || "");
      return 0;
    });

    return result;
  }, [products, productSearch, selectedCategory, selectedBrand, selectedStatus, productSort]);

  const paginatedProducts = useMemo(() => {
    const start = (productPage - 1) * productPageSize;
    return filteredProducts.slice(start, start + productPageSize);
  }, [filteredProducts, productPage, productPageSize]);

  // --- Filtered Categories ---
  const filteredCategories = useMemo(() => {
    return categories.filter(c => 
      !catSearch || c.name.toLowerCase().includes(catSearch.toLowerCase()) || c.slug.toLowerCase().includes(catSearch.toLowerCase())
    );
  }, [categories, catSearch]);

  const paginatedCategories = useMemo(() => {
    const start = (catPage - 1) * catPageSize;
    return filteredCategories.slice(start, start + catPageSize);
  }, [filteredCategories, catPage, catPageSize]);

  // --- Filtered Brands ---
  const filteredBrands = useMemo(() => {
    return brands.filter(b => 
      !brandSearch || b.name.toLowerCase().includes(brandSearch.toLowerCase()) || b.slug.toLowerCase().includes(brandSearch.toLowerCase())
    );
  }, [brands, brandSearch]);

  const paginatedBrands = useMemo(() => {
    const start = (brandPage - 1) * brandPageSize;
    return filteredBrands.slice(start, start + brandPageSize);
  }, [filteredBrands, brandPage, brandPageSize]);

  // --- Handlers ---
  const handleDeleteProduct = (productId: string, productName: string) => {
    if (!confirm(`¿Estás seguro de eliminar el producto "${productName}"? Si tiene órdenes previas, se archivará automáticamente para conservar el historial.`)) return;

    setDeletingId(productId);
    startTransition(async () => {
      const res = await deleteProduct(productId);
      setDeletingId(null);
      if (res.error) {
        alert(res.error);
      } else if (res.message) {
        alert(res.message);
      }
    });
  };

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
        setCatForm({ ...catForm, imagePath: data.url });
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
      <div className="card-urbiko rounded-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-[#262626] bg-[#0d0d0d] overflow-x-auto">
          <button 
            onClick={() => setActiveTab('products')} 
            className={`flex-1 min-w-[130px] py-3.5 px-4 flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold transition-colors ${
              activeTab === 'products' 
                ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' 
                : 'text-gray-400 hover:text-white hover:bg-[#141414]'
            }`}
          >
            <Package className="w-4 h-4" /> 
            <span>Productos ({products.length})</span>
          </button>

          <button 
            onClick={() => setActiveTab('categories')} 
            className={`flex-1 min-w-[130px] py-3.5 px-4 flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold transition-colors ${
              activeTab === 'categories' 
                ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' 
                : 'text-gray-400 hover:text-white hover:bg-[#141414]'
            }`}
          >
            <Layers className="w-4 h-4" /> 
            <span>Categorías ({categories.length})</span>
          </button>

          <button 
            onClick={() => setActiveTab('brands')} 
            className={`flex-1 min-w-[130px] py-3.5 px-4 flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider font-semibold transition-colors ${
              activeTab === 'brands' 
                ? 'text-[#44c2cf] border-b-2 border-[#44c2cf] bg-[#44c2cf]/5' 
                : 'text-gray-400 hover:text-white hover:bg-[#141414]'
            }`}
          >
            <Tag className="w-4 h-4" /> 
            <span>Marcas ({brands.length})</span>
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {/* TAB 1: PRODUCTOS */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              {/* Header and Add Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold font-heading uppercase tracking-wider text-white">
                    Catálogo de Productos
                  </h2>
                  <p className="text-xs font-mono text-gray-500 mt-0.5">
                    Inventario maestro, siluetas, ediciones y estado de publicación
                  </p>
                </div>
                <a 
                  href="/admin/catalog/products/new" 
                  className="btn-primary flex items-center justify-center gap-2 text-xs py-2.5 px-4 self-start sm:self-auto shadow-[0_0_15px_rgba(68,194,207,0.2)]"
                >
                  <Plus className="w-4 h-4" /> 
                  <span>Nuevo Producto</span>
                </a>
              </div>

              {/* Responsive Filter Toolbar */}
              <div className="p-3.5 sm:p-4 bg-[#0a0a0a] border border-[#222] rounded-sm space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                  {/* Search Bar */}
                  <div className="sm:col-span-2 lg:col-span-4 relative">
                    <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, SKU o silueta..."
                      value={productSearch}
                      onChange={(e) => {
                        setProductSearch(e.target.value);
                        setProductPage(1);
                      }}
                      className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm pl-9 pr-3 py-2 outline-none"
                    />
                  </div>

                  {/* Category Filter */}
                  <div className="lg:col-span-2">
                    <select
                      value={selectedCategory}
                      onChange={(e) => {
                        setSelectedCategory(e.target.value);
                        setProductPage(1);
                      }}
                      className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
                    >
                      <option value="all">Categoría: Todas</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Brand Filter */}
                  <div className="lg:col-span-2">
                    <select
                      value={selectedBrand}
                      onChange={(e) => {
                        setSelectedBrand(e.target.value);
                        setProductPage(1);
                      }}
                      className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
                    >
                      <option value="all">Marca: Todas</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Status Filter */}
                  <div className="lg:col-span-2">
                    <select
                      value={selectedStatus}
                      onChange={(e) => {
                        setSelectedStatus(e.target.value);
                        setProductPage(1);
                      }}
                      className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
                    >
                      <option value="all">Estado: Todos</option>
                      <option value="active">Solo Activos</option>
                      <option value="inactive">Inactivos / Archivados</option>
                      <option value="tradein">Trade-In Recompra {tradeInCount > 0 ? `(${tradeInCount})` : ''}</option>
                    </select>
                  </div>

                  {/* Sorting Filter */}
                  <div className="lg:col-span-2">
                    <select
                      value={productSort}
                      onChange={(e) => setProductSort(e.target.value)}
                      className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
                    >
                      <option value="name-asc">Orden: Nombre (A-Z)</option>
                      <option value="name-desc">Orden: Nombre (Z-A)</option>
                      <option value="price-asc">Precio: Menor a Mayor</option>
                      <option value="price-desc">Precio: Mayor a Menor</option>
                      <option value="sku">Orden por SKU</option>
                    </select>
                  </div>
                </div>

                {/* Filter info badges */}
                {(productSearch || selectedCategory !== "all" || selectedBrand !== "all" || selectedStatus !== "all") && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1a1a1a] text-[11px] font-mono">
                    <span className="text-gray-400">
                      Coincidencias encontradas: <strong className="text-[#44c2cf]">{filteredProducts.length}</strong> de {products.length} productos
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setProductSearch("");
                        setSelectedCategory("all");
                        setSelectedBrand("all");
                        setSelectedStatus("all");
                        setProductPage(1);
                      }}
                      className="text-amber-400 hover:text-amber-300 underline"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                )}
              </div>

              {/* Table Container */}
              <div className="overflow-x-auto border border-[#222] rounded-sm">
                <table className="w-full text-left text-xs text-gray-400">
                  <thead className="uppercase bg-[#0d0d0d] text-gray-300 font-mono border-b border-[#262626]">
                    <tr>
                      <th className="px-4 py-3.5">SKU / Producto</th>
                      <th className="px-4 py-3.5 hidden md:table-cell">Categoría</th>
                      <th className="px-4 py-3.5 hidden sm:table-cell">Marca</th>
                      <th className="px-4 py-3.5">Precio Retail</th>
                      <th className="px-4 py-3.5">Estado</th>
                      <th className="px-4 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e] bg-[#050505]">
                    {paginatedProducts.map((p) => {
                      const isDeleting = deletingId === p.id;
                      const isTradeIn = p.metaTitle?.toUpperCase() === 'TRADE_IN' || (Boolean(p.metaDescription) && p.metaDescription.includes('conditionGrade'));

                      return (
                        <tr key={p.id} className="hover:bg-[#141414] transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-white font-heading tracking-wide uppercase">
                              {p.name}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] font-mono text-[#44c2cf] font-bold">{p.sku}</span>
                              {isTradeIn && (
                                <span className="px-1.5 py-0.2 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[9px] font-mono font-bold uppercase rounded-sm flex items-center gap-0.5">
                                  <Sparkles className="w-2.5 h-2.5" /> Trade-In
                                </span>
                              )}
                            </div>
                            {/* Mobile only details */}
                            <div className="text-[11px] text-gray-500 sm:hidden mt-1 font-mono">
                              {p.brandName} • {p.categoryName}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 hidden md:table-cell font-mono text-gray-300">
                            {p.categoryName || "General"}
                          </td>

                          <td className="px-4 py-3.5 hidden sm:table-cell font-mono text-gray-300">
                            {p.brandName || "Urbiko"}
                          </td>

                          <td className="px-4 py-3.5 font-mono text-white font-bold whitespace-nowrap">
                            {formatMoney(p.basePriceCents)}
                          </td>

                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded-sm border ${
                              p.status === 'active' 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                                : p.status === 'archived'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            }`}>
                              {p.status === 'active' ? 'Activo' : p.status === 'archived' ? 'Archivado' : 'Inactivo'}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <a 
                                href={`/admin/catalog/products/${p.id}`} 
                                className="text-gray-400 hover:text-[#44c2cf] p-1.5 rounded-sm hover:bg-[#1a1a1a] transition-colors"
                                title="Editar producto y variantes"
                              >
                                <Edit2 className="w-4 h-4" />
                              </a>
                              <button 
                                type="button"
                                onClick={() => handleDeleteProduct(p.id, p.name)}
                                disabled={isDeleting || isPending}
                                className="text-gray-400 hover:text-red-400 p-1.5 rounded-sm hover:bg-red-500/10 transition-colors disabled:opacity-40"
                                title="Eliminar / Archivar producto"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-gray-500 font-mono text-xs">
                          No se encontraron productos con los filtros seleccionados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <TablePagination
                currentPage={productPage}
                totalItems={filteredProducts.length}
                pageSize={productPageSize}
                onPageChange={setProductPage}
                onPageSizeChange={setProductPageSize}
                itemLabel="productos"
              />
            </div>
          )}

          {/* TAB 2: CATEGORÍAS */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold font-heading uppercase tracking-wider text-white">
                    Listado de Categorías
                  </h2>
                  <p className="text-xs font-mono text-gray-500 mt-0.5">
                    Clasificación de siluetas, colecciones y navegación
                  </p>
                </div>
                <button 
                  onClick={() => openCatModal()} 
                  className="btn-primary flex items-center justify-center gap-2 text-xs py-2.5 px-4 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" /> 
                  <span>Nueva Categoría</span>
                </button>
              </div>

              {/* Search Toolbar */}
              <div className="p-3 bg-[#0a0a0a] border border-[#222] rounded-sm max-w-md relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar categoría..."
                  value={catSearch}
                  onChange={(e) => {
                    setCatSearch(e.target.value);
                    setCatPage(1);
                  }}
                  className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm pl-9 pr-3 py-1.5 outline-none"
                />
              </div>

              <div className="overflow-x-auto border border-[#222] rounded-sm">
                <table className="w-full text-left text-xs text-gray-400">
                  <thead className="uppercase bg-[#0d0d0d] text-gray-300 font-mono border-b border-[#262626]">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Slug (URL)</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e] bg-[#050505]">
                    {paginatedCategories.map((c) => (
                      <tr key={c.id} className="hover:bg-[#141414] transition-colors">
                        <td className="px-4 py-3.5 font-semibold text-white font-mono">{c.name}</td>
                        <td className="px-4 py-3.5 font-mono text-[#44c2cf]">{c.slug}</td>
                        <td className="px-4 py-3.5">
                          <span className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded-sm border ${
                            c.isActive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                          }`}>
                            {c.isActive ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button onClick={() => openCatModal(c)} className="text-[#44c2cf] hover:text-cyan-300 p-1.5"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteCategory(c.id)} disabled={isPending} className="text-red-400 hover:text-red-300 p-1.5 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {filteredCategories.length === 0 && (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500 font-mono">No hay categorías registradas.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <TablePagination
                currentPage={catPage}
                totalItems={filteredCategories.length}
                pageSize={catPageSize}
                onPageChange={setCatPage}
                onPageSizeChange={setCatPageSize}
                itemLabel="categorías"
              />
            </div>
          )}

          {/* TAB 3: MARCAS */}
          {activeTab === 'brands' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold font-heading uppercase tracking-wider text-white">
                    Listado de Marcas
                  </h2>
                  <p className="text-xs font-mono text-gray-500 mt-0.5">
                    Fabricantes autorizados en inventario
                  </p>
                </div>
                <button 
                  onClick={() => openBrandModal()} 
                  className="btn-primary flex items-center justify-center gap-2 text-xs py-2.5 px-4 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" /> 
                  <span>Nueva Marca</span>
                </button>
              </div>

              {/* Search Toolbar */}
              <div className="p-3 bg-[#0a0a0a] border border-[#222] rounded-sm max-w-md relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar marca..."
                  value={brandSearch}
                  onChange={(e) => {
                    setBrandSearch(e.target.value);
                    setBrandPage(1);
                  }}
                  className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm pl-9 pr-3 py-1.5 outline-none"
                />
              </div>

              <div className="overflow-x-auto border border-[#222] rounded-sm">
                <table className="w-full text-left text-xs text-gray-400">
                  <thead className="uppercase bg-[#0d0d0d] text-gray-300 font-mono border-b border-[#262626]">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Slug (URL)</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e1e1e] bg-[#050505]">
                    {paginatedBrands.map((b) => (
                      <tr key={b.id} className="hover:bg-[#141414] transition-colors">
                        <td className="px-4 py-3.5 font-semibold text-white font-mono">{b.name}</td>
                        <td className="px-4 py-3.5 font-mono text-[#44c2cf]">{b.slug}</td>
                        <td className="px-4 py-3.5">
                          <span className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded-sm border ${
                            b.isActive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                          }`}>
                            {b.isActive ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button onClick={() => openBrandModal(b)} className="text-[#44c2cf] hover:text-cyan-300 p-1.5"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteBrand(b.id)} disabled={isPending} className="text-red-400 hover:text-red-300 p-1.5 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {filteredBrands.length === 0 && (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500 font-mono">No hay marcas registradas.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <TablePagination
                currentPage={brandPage}
                totalItems={filteredBrands.length}
                pageSize={brandPageSize}
                onPageChange={setBrandPage}
                onPageSizeChange={setBrandPageSize}
                itemLabel="marcas"
              />
            </div>
          )}
        </div>
      </div>

      {/* Modal Categoría */}
      {isCatModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="card-urbiko rounded-sm w-full max-w-md p-6 border border-[#262626] bg-[#121212]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-base font-bold font-heading uppercase tracking-wider text-white">
                {catForm.id ? "Editar Categoría" : "Nueva Categoría"}
              </h3>
              <button onClick={() => setIsCatModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1">Nombre</label>
                <input required type="text" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 text-white text-xs font-mono outline-none" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1">Slug (URL)</label>
                <input required type="text" value={catForm.slug} onChange={e => setCatForm({ ...catForm, slug: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 text-white text-xs font-mono outline-none" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1">Imagen (URL o subir local)</label>
                <div className="flex gap-2">
                  <label className="bg-[#1a1a1a] hover:bg-[#222] border border-[#333] rounded-sm px-3 py-2 flex items-center justify-center cursor-pointer transition-colors text-xs font-mono text-gray-300">
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Subir'}
                    <input type="file" accept="image/*" className="hidden" disabled={isUploading} onChange={handleFileUpload} />
                  </label>
                  <input type="text" value={catForm.imagePath} onChange={e => setCatForm({ ...catForm, imagePath: e.target.value })} placeholder="/images/categories/example.jpg" className="flex-1 bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2 text-white text-xs font-mono outline-none" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={catForm.isActive} onChange={e => setCatForm({ ...catForm, isActive: e.target.checked })} id="catActive" className="w-4 h-4 bg-[#0a0a0a] border-[#333] rounded-sm text-[#44c2cf] focus:ring-[#44c2cf]" />
                <label htmlFor="catActive" className="text-xs font-mono uppercase text-gray-400">Activa</label>
              </div>
              <button type="submit" disabled={isPending} className="w-full btn-primary py-2.5 flex items-center justify-center gap-2 text-xs">
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />} Guardar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Marca */}
      {isBrandModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="card-urbiko rounded-sm w-full max-w-md p-6 border border-[#262626] bg-[#121212]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-base font-bold font-heading uppercase tracking-wider text-white">
                {brandForm.id ? "Editar Marca" : "Nueva Marca"}
              </h3>
              <button onClick={() => setIsBrandModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBrand} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1">Nombre</label>
                <input required type="text" value={brandForm.name} onChange={e => setBrandForm({ ...brandForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 text-white text-xs font-mono outline-none" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-gray-400 mb-1">Slug (URL)</label>
                <input required type="text" value={brandForm.slug} onChange={e => setBrandForm({ ...brandForm, slug: e.target.value })} className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] rounded-sm p-2.5 text-white text-xs font-mono outline-none" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={brandForm.isActive} onChange={e => setBrandForm({ ...brandForm, isActive: e.target.checked })} id="brandActive" className="w-4 h-4 bg-[#0a0a0a] border-[#333] rounded-sm text-[#44c2cf] focus:ring-[#44c2cf]" />
                <label htmlFor="brandActive" className="text-xs font-mono uppercase text-gray-400">Activa</label>
              </div>
              <button type="submit" disabled={isPending} className="w-full btn-primary py-2.5 flex items-center justify-center gap-2 text-xs">
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />} Guardar
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
