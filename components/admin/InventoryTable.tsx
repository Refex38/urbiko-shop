"use client";

import { useState, useMemo } from "react";
import { Search, Save, Edit2, Filter, AlertCircle, ArrowUpDown } from "lucide-react";
import { updateVariantStock } from "@/app/actions/inventory";
import TablePagination from "./TablePagination";

export interface InventoryItem {
  variantId: string;
  productName: string;
  sku: string;
  color: string;
  sizeUs: string;
  onHand: number;
  reserved: number;
}

export default function InventoryTable({ 
  items, 
  locationId 
}: { 
  items: InventoryItem[]; 
  locationId: string; 
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStockStatus, setSelectedStockStatus] = useState("all");
  const [selectedSize, setSelectedSize] = useState("all");
  const [sortField, setSortField] = useState("name-asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Edit stock inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  // Extract unique sizes for filter
  const uniqueSizes = useMemo(() => {
    const set = new Set<string>();
    items.forEach(i => {
      if (i.sizeUs) set.add(i.sizeUs);
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [items]);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    let result = items.filter(item => {
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        item.productName.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term) ||
        item.color.toLowerCase().includes(term);

      const available = item.onHand - item.reserved;

      let matchStatus = true;
      if (selectedStockStatus === "in_stock") matchStatus = available > 0;
      else if (selectedStockStatus === "low_stock") matchStatus = available > 0 && available <= 2;
      else if (selectedStockStatus === "out_of_stock") matchStatus = available <= 0;
      else if (selectedStockStatus === "reserved") matchStatus = item.reserved > 0;

      const matchSize = selectedSize === "all" || item.sizeUs === selectedSize;

      return matchSearch && matchStatus && matchSize;
    });

    result.sort((a, b) => {
      const availA = a.onHand - a.reserved;
      const availB = b.onHand - b.reserved;

      if (sortField === "name-asc") return a.productName.localeCompare(b.productName);
      if (sortField === "name-desc") return b.productName.localeCompare(a.productName);
      if (sortField === "avail-desc") return availB - availA;
      if (sortField === "avail-asc") return availA - availB;
      if (sortField === "onhand-desc") return b.onHand - a.onHand;
      if (sortField === "reserved-desc") return b.reserved - a.reserved;
      return 0;
    });

    return result;
  }, [items, searchTerm, selectedStockStatus, selectedSize, sortField]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const startEdit = (id: string, currentStock: number) => {
    setEditingId(id);
    setEditStock(currentStock);
  };

  const saveEdit = async (variantId: string) => {
    setLoading(true);
    const res = await updateVariantStock(variantId, locationId, editStock);
    setLoading(false);
    
    if (res.success) {
      setEditingId(null);
    } else {
      alert("Error al actualizar stock: " + res.error);
    }
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden">
      {/* Search and Filters Toolbar */}
      <div className="bg-[#0c0c0c] px-4 sm:px-6 py-3.5 border-b border-[#262626] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2 border border-[#262626] rounded-sm leading-5 bg-[#050505] text-white placeholder-gray-500 focus:outline-none focus:border-[#44c2cf] text-xs font-mono transition-colors"
              placeholder="Buscar por modelo, SKU o color..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Availability Status Filter */}
          <div className="lg:col-span-3">
            <select
              value={selectedStockStatus}
              onChange={(e) => {
                setSelectedStockStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Existencias: Todas</option>
              <option value="in_stock">Disponibles (Mayor a 0)</option>
              <option value="low_stock">Stock Crítico (1 o 2 pares)</option>
              <option value="out_of_stock">Agotado (0 disponibles)</option>
              <option value="reserved">Con Reservas Activas</option>
            </select>
          </div>

          {/* Size Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedSize}
              onChange={(e) => {
                setSelectedSize(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="all">Talla: Todas</option>
              {uniqueSizes.map((sz) => (
                <option key={sz} value={sz}>{sz} US</option>
              ))}
            </select>
          </div>

          {/* Sort By Filter */}
          <div className="lg:col-span-3">
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value)}
              className="w-full bg-[#121212] border border-[#262626] focus:border-[#44c2cf] text-white text-xs font-mono rounded-sm px-2.5 py-2 outline-none"
            >
              <option value="name-asc">Orden: Modelo (A-Z)</option>
              <option value="name-desc">Orden: Modelo (Z-A)</option>
              <option value="avail-desc">Disponible: Mayor a Menor</option>
              <option value="avail-asc">Disponible: Menor a Mayor</option>
              <option value="onhand-desc">Stock Físico: Mayor</option>
              <option value="reserved-desc">Más Reservados</option>
            </select>
          </div>
        </div>

        {/* Filter Badges & Reset */}
        {(searchTerm || selectedStockStatus !== "all" || selectedSize !== "all") && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1a1a1a] text-[11px] font-mono">
            <span className="text-gray-400">
              Coincidencias encontradas: <strong className="text-[#44c2cf]">{filteredItems.length}</strong> de {items.length} variantes
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedStockStatus("all");
                setSelectedSize("all");
                setCurrentPage(1);
              }}
              className="text-amber-400 hover:text-amber-300 underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#1f1f1f]">
          <thead className="bg-[#0a0a0a] border-b border-[#262626]">
            <tr>
              <th className="px-4 sm:px-6 py-3 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                SKU / Variante
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Talla
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Stock Físico
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Reservado
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Disponible
              </th>
              <th className="px-4 sm:px-6 py-3 text-right text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f1f1f] bg-[#050505]">
            {paginatedItems.map((item) => {
              const available = item.onHand - item.reserved;
              const isEditing = editingId === item.variantId;
              
              return (
                <tr key={item.variantId} className="hover:bg-[#141414] transition-colors">
                  <td className="px-4 sm:px-6 py-3.5">
                    <div className="text-white font-heading font-bold text-xs sm:text-sm uppercase tracking-wide">
                      {item.productName}
                    </div>
                    <div className="text-[11px] text-[#44c2cf] font-mono mt-0.5 font-bold">
                      {item.sku}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {item.color}
                    </div>
                  </td>

                  <td className="px-4 sm:px-6 py-3.5 text-center text-xs text-gray-300 font-mono font-bold">
                    {item.sizeUs} US
                  </td>

                  <td className="px-4 sm:px-6 py-3.5 text-center">
                    {isEditing ? (
                      <input 
                        type="number" 
                        className="w-16 bg-[#050505] text-white text-center border border-[#44c2cf] rounded-sm py-1 font-mono text-xs focus:outline-none"
                        value={editStock}
                        onChange={(e) => setEditStock(parseInt(e.target.value) || 0)}
                        min={item.reserved}
                      />
                    ) : (
                      <span className="text-white font-mono text-xs sm:text-sm font-semibold">
                        {item.onHand}
                      </span>
                    )}
                  </td>

                  <td className="px-4 sm:px-6 py-3.5 text-center text-xs font-mono">
                    <span className={item.reserved > 0 ? "text-amber-400 font-bold" : "text-gray-500"}>
                      {item.reserved}
                    </span>
                  </td>

                  <td className="px-4 sm:px-6 py-3.5 text-center font-mono text-xs sm:text-sm font-bold">
                    <span className={`px-2 py-0.5 rounded-sm border text-[11px] ${
                      available > 2
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        : available > 0
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                        : "bg-red-500/10 text-red-400 border-red-500/30"
                    }`}>
                      {available}
                    </span>
                  </td>

                  <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                    {isEditing ? (
                      <div className="flex justify-end gap-2 text-xs font-mono uppercase">
                        <button 
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="text-gray-400 hover:text-white px-2 py-1"
                        >
                          Cancelar
                        </button>
                        <button 
                          type="button"
                          onClick={() => saveEdit(item.variantId)}
                          disabled={loading}
                          className="btn-primary py-1 px-2.5 flex items-center font-bold text-xs"
                        >
                          <Save className="w-3.5 h-3.5 mr-1" />
                          {loading ? "..." : "Guardar"}
                        </button>
                      </div>
                    ) : (
                      <button 
                        type="button"
                        onClick={() => startEdit(item.variantId, item.onHand)}
                        className="text-gray-400 hover:text-[#44c2cf] p-1.5 rounded-sm hover:bg-[#1a1a1a] transition-colors"
                        title="Modificar stock físico"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            
            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500 font-mono text-xs">
                  No se encontraron resultados en el inventario para los filtros actuales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <TablePagination
        currentPage={currentPage}
        totalItems={filteredItems.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="variantes"
      />
    </div>
  );
}
