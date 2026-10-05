"use client";

import { useState } from "react";
import { assignNewRfidTag, replaceRfidTag } from "@/app/actions/rfid";
import { Tag, RefreshCcw, SmartphoneNfc } from "lucide-react";

export default function RfidScanner({ 
  variants, 
  mode, 
  oldTagId = "" 
}: { 
  variants?: any[], 
  mode: 'assign' | 'replace',
  oldTagId?: string 
}) {
  const [status, setStatus] = useState<string>("Esperando...");
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Filtrar variantes según el texto de búsqueda
  const filteredVariants = variants?.filter(v => {
    const search = searchTerm.toLowerCase();
    return v.product.name.toLowerCase().includes(search) || 
           v.colorName.toLowerCase().includes(search);
  }) || [];

  const startScan = async () => {
    if (mode === 'assign' && !selectedVariant) {
      alert("Selecciona un modelo primero");
      return;
    }

    try {
      if (!('NDEFReader' in window)) {
        alert("Web NFC no está soportado en este dispositivo/navegador. Usa un escáner físico enfocado en el campo de texto inferior.");
        return;
      }

      setStatus("Acerca el celular a la tarjeta/chip NFC...");
      const ndef = new (window as any).NDEFReader();
      await ndef.scan();
      
      ndef.addEventListener("reading", async ({ serialNumber }: any) => {
        let epc = serialNumber.replace(/:/g, "").toUpperCase();
        if (epc.length < 24) {
          epc = epc.padEnd(24, '0');
        }
        setStatus(`Chip detectado: ${epc}`);
        await processScannedTag(epc);
      });
      
      ndef.addEventListener("readingerror", () => {
        setStatus("Error al leer, intenta de nuevo.");
      });
    } catch (error: any) {
      setStatus(`Error: ${error.message}`);
    }
  };

  const processScannedTag = async (epc: string) => {
    setLoading(true);
    let res;
    if (mode === 'assign') {
      res = await assignNewRfidTag(selectedVariant, epc);
    } else {
      res = await replaceRfidTag(oldTagId, epc);
    }
    
    setLoading(false);
    if (res.success) {
      setStatus("¡Guardado exitosamente!");
      setTimeout(() => setStatus("Esperando..."), 3000);
    } else {
      setStatus(`Fallo: ${res.error}`);
    }
  };

  return (
    <div className="bg-[#111] p-6 rounded-xl border border-[#222]">
      {mode === 'assign' && variants && (
        <div className="mb-6 space-y-3">
          <label className="block text-sm font-medium text-gray-400">Selecciona la variante a registrar</label>
          <input 
            type="text"
            placeholder="Buscar modelo o color..."
            className="w-full bg-black border border-[#333] rounded-lg p-3 text-white focus:border-[#44c2cf] focus:outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select 
            className="w-full bg-black border border-[#333] rounded-lg p-3 text-white focus:border-[#44c2cf] focus:outline-none"
            value={selectedVariant}
            onChange={(e) => setSelectedVariant(e.target.value)}
            size={filteredVariants.length > 5 ? 5 : undefined}
          >
            <option value="">-- {filteredVariants.length === 0 ? 'Sin resultados' : 'Elige un Sneaker'} --</option>
            {filteredVariants.map(v => (
              <option key={v.id} value={v.id} className="p-2">
                {v.product.name} - Color: {v.colorName} - Talla: {v.sizeUs}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col items-center justify-center p-8 bg-black/50 border border-dashed border-[#333] rounded-lg mb-4">
        <SmartphoneNfc className={`w-16 h-16 ${loading ? 'text-yellow-500 animate-pulse' : 'text-[#44c2cf]'} mb-4`} />
        <p className="text-gray-300 font-mono text-sm text-center max-w-xs">{status}</p>
      </div>

      <button
        onClick={startScan}
        disabled={loading}
        className="w-full flex justify-center py-3 px-4 rounded shadow-sm text-sm font-bold text-black bg-[#44c2cf] hover:bg-[#5ce1ee] transition-all mb-4"
      >
        {mode === 'assign' ? 'Escanear con Celular (NFC)' : 'Escanear Tarjeta de Reemplazo (NFC)'}
      </button>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin text-[#44c2cf]' : 'text-gray-500'}`} />
        </div>
        <input 
          type="text" 
          placeholder="O escanea con lector externo aquí..." 
          className="w-full bg-black border border-[#333] rounded-lg py-3 pl-10 pr-4 text-white text-sm focus:border-[#44c2cf] focus:outline-none"
          disabled={loading || (mode === 'assign' && !selectedVariant)}
          onKeyDown={async (e) => {
            if (e.key === 'Enter' && e.currentTarget.value) {
              e.preventDefault();
              let epc = e.currentTarget.value.trim().toUpperCase();
              if (epc.length < 24) epc = epc.padEnd(24, '0');
              await processScannedTag(epc);
              e.currentTarget.value = '';
            }
          }}
        />
      </div>
    </div>
  );
}
