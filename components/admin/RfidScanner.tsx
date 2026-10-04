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
        // Fallback para testing en PC (generar EPC falso de 24 caracteres HEX)
        const generateHex = (len: number) => Array.from({length: len}, () => Math.floor(Math.random()*16).toString(16)).join('').toUpperCase();
        const fakeEpc = generateHex(24);
        setStatus(`Simulando escaneo: ${fakeEpc}`);
        await processScannedTag(fakeEpc);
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
        className="w-full flex justify-center py-3 px-4 rounded shadow-sm text-sm font-bold text-black bg-[#44c2cf] hover:bg-[#5ce1ee] transition-all"
      >
        {mode === 'assign' ? 'Escanear y Asignar' : 'Escanear Tarjeta de Reemplazo'}
      </button>
    </div>
  );
}
