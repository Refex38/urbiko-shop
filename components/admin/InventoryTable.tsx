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
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-lg">
      <div className="bg-[#111] px-4 sm:px-6 py-4 border-b border-[#222]">
        <div className="relative w-full max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-[#333] rounded-md leading-5 bg-black text-gray-300 placeholder-gray-500 focus:outline-none focus:border-[#44c2cf] focus:ring-1 focus:ring-[#44c2cf] sm:text-sm"
            placeholder="Buscar por modelo, SKU o color..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#222]">
          <thead className="bg-[#111]">
            <tr>
              <th className="px-4 sm:px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">SKU / Variante</th>
              <th className="px-4 sm:px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Talla</th>
              <th className="px-4 sm:px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Físico</th>
              <th className="px-4 sm:px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Reservado</th>
              <th className="px-4 sm:px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Disponible</th>
              <th className="px-4 sm:px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222] bg-[#0a0a0a]">
            {filteredItems.map((item) => {
              const available = item.onHand - item.reserved;
              const isEditing = editingId === item.variantId;
              
              return (
                <tr key={item.variantId} className="hover:bg-[#111] transition-colors">
                  <td className="px-4 sm:px-6 py-4">
                    <div className="text-white font-bold text-sm sm:text-base">{item.productName}</div>
                    <div className="text-xs text-gray-500 font-mono mt-1">{item.sku}</div>
                    <div className="text-xs text-gray-400 mt-1">{item.color}</div>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center text-sm text-gray-300 font-mono">
                    {item.sizeUs}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center">
                    {isEditing ? (
                      <input 
                        type="number" 
                        className="w-20 bg-black text-white text-center border border-[#44c2cf] rounded py-1"
                        value={editStock}
                        onChange={(e) => setEditStock(parseInt(e.target.value) || 0)}
                        min={item.reserved}
                      />
                    ) : (
                      <span className="text-white font-mono">{item.onHand}</span>
                    )}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center text-sm font-mono text-yellow-500">
                    {item.reserved}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center font-mono font-bold">
                    <span className={available > 0 ? "text-green-400" : "text-red-400"}>
                      {available}
                    </span>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setEditingId(null)}
                          className="text-gray-400 hover:text-white px-2 py-1"
                        >
                          Cancelar
                        </button>
                        <button 
                          onClick={() => saveEdit(item.variantId)}
                          disabled={loading}
                          className="text-[#44c2cf] hover:text-[#5ce1ee] px-2 py-1 flex items-center"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          {loading ? "..." : "Guardar"}
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => startEdit(item.variantId, item.onHand)}
                        className="text-gray-400 hover:text-white"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            
            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  No se encontraron resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
