"use client";

import { useState } from "react";
import { Search, Save, Edit2 } from "lucide-react";
import { updateVariantStock } from "@/app/actions/inventory";

export default function InventoryTable({ items, locationId }: { items: any[], locationId: string }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const filteredItems = items.filter(item => {
    const term = searchTerm.toLowerCase();
    return item.productName.toLowerCase().includes(term) ||
           item.sku.toLowerCase().includes(term) ||
           item.color.toLowerCase().includes(term);
  });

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
      alert("Error al actualizar: " + res.error);
    }
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden">
      <div className="bg-[#0c0c0c] px-4 sm:px-6 py-3.5 border-b border-[#262626]">
        <div className="relative w-full max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2 border border-[#262626] rounded-sm leading-5 bg-[#050505] text-white placeholder-gray-500 focus:outline-none focus:border-[#44c2cf] text-xs font-mono transition-colors"
            placeholder="Buscar por modelo, SKU o color..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#1f1f1f]">
          <thead className="bg-[#0a0a0a] border-b border-[#262626]">
            <tr>
              <th className="px-4 sm:px-6 py-3 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">SKU / Variante</th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">Talla</th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">Físico</th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">Reservado</th>
              <th className="px-4 sm:px-6 py-3 text-center text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">Disponible</th>
              <th className="px-4 sm:px-6 py-3 text-right text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1f1f1f] bg-[#000000]">
            {filteredItems.map((item) => {
              const available = item.onHand - item.reserved;
              const isEditing = editingId === item.variantId;
              
              return (
                <tr key={item.variantId} className="hover:bg-[#141414] transition-colors">
                  <td className="px-4 sm:px-6 py-3.5">
                    <div className="text-white font-heading font-bold text-xs sm:text-sm uppercase tracking-wide">{item.productName}</div>
                    <div className="text-[11px] text-gray-500 font-mono mt-0.5">{item.sku}</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">{item.color}</div>
                  </td>
                  <td className="px-4 sm:px-6 py-3.5 text-center text-xs text-gray-300 font-mono">
                    {item.sizeUs}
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
                      <span className="text-white font-mono text-xs sm:text-sm">{item.onHand}</span>
                    )}
                  </td>
                  <td className="px-4 sm:px-6 py-3.5 text-center text-xs font-mono text-amber-400">
                    {item.reserved}
                  </td>
                  <td className="px-4 sm:px-6 py-3.5 text-center font-mono text-xs sm:text-sm font-bold">
                    <span className={available > 0 ? "text-emerald-400" : "text-red-400"}>
                      {available}
                    </span>
                  </td>
                  <td className="px-4 sm:px-6 py-3.5 text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-2 text-xs font-mono uppercase">
                        <button 
                          onClick={() => setEditingId(null)}
                          className="text-gray-400 hover:text-white px-2 py-1"
                        >
                          Cancelar
                        </button>
                        <button 
                          onClick={() => saveEdit(item.variantId)}
                          disabled={loading}
                          className="text-[#44c2cf] hover:text-[#5ce1ee] px-2 py-1 flex items-center font-bold"
                        >
                          <Save className="w-3.5 h-3.5 mr-1" />
                          {loading ? "..." : "Guardar"}
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => startEdit(item.variantId, item.onHand)}
                        className="text-gray-400 hover:text-[#44c2cf] transition-colors p-1"
                        title="Editar stock"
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
                  No se encontraron resultados en el inventario.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
