"use client";

import { useState } from "react";
import { RefreshCcw, Search } from "lucide-react";
import RfidScanner from "./RfidScanner";

export default function ActiveTagsList({ activeTags }: { activeTags: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredTags = activeTags.filter((tag) => {
    const search = searchTerm.toLowerCase();
    const productName = tag.unit?.variant?.product?.name?.toLowerCase() || "";
    const color = tag.unit?.variant?.colorName?.toLowerCase() || "";
    const epc = tag.epc?.toLowerCase() || "";
    return productName.includes(search) || color.includes(search) || epc.includes(search);
  });

  return (
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-lg">
      <div className="bg-[#111] px-6 py-4 border-b border-[#222] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-white whitespace-nowrap">
          Etiquetas Activas ({activeTags.length})
        </h2>
        
        {/* Buscador */}
        <div className="relative w-full sm:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-[#333] rounded-md leading-5 bg-black text-gray-300 placeholder-gray-500 focus:outline-none focus:border-[#44c2cf] focus:ring-1 focus:ring-[#44c2cf] sm:text-sm"
            placeholder="Buscar por modelo, color o código EPC..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      <div className="p-0 overflow-y-auto max-h-[60vh]">
        <ul className="divide-y divide-[#222]">
          {filteredTags.map((tag: any) => (
            <li key={tag.id} className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between sm:items-center hover:bg-[#111] transition-colors">
              <div>
                <h3 className="text-white font-bold">{tag.unit?.variant?.product?.name}</h3>
                <p className="text-sm text-gray-500">Talla: {tag.unit?.variant?.sizeUs} | Color: {tag.unit?.variant?.colorName}</p>
                <p className="text-xs text-[#44c2cf] font-mono mt-2 break-all">Tag EPC: {tag.epc}</p>
              </div>
              <div className="mt-4 sm:mt-0 flex-shrink-0 w-full sm:w-64">
                <details className="group">
                  <summary className="list-none cursor-pointer flex items-center justify-start sm:justify-end text-sm text-yellow-500 hover:text-yellow-400">
                    <RefreshCcw className="w-4 h-4 mr-2" />
                    Reemplazar (Perdido)
                  </summary>
                  <div className="mt-4 p-4 bg-black border border-yellow-500/30 rounded-lg">
                    <p className="text-xs text-gray-400 mb-3 text-center">Escanea la nueva etiqueta para invalidar la anterior.</p>
                    <RfidScanner mode="replace" oldTagId={tag.id} />
                  </div>
                </details>
              </div>
            </li>
          ))}
          {filteredTags.length === 0 && (
            <li className="p-8 text-center text-gray-400">
              {activeTags.length === 0 ? "No hay etiquetas activas." : "No se encontraron coincidencias."}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
