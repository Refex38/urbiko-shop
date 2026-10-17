"use client";

import { useState } from "react";
import { assignNewRfidTag, replaceRfidTag } from "@/app/actions/rfid";
import { 
  SmartphoneNfc, 
  RefreshCcw, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  ShieldCheck, 
  Cpu, 
  ArrowRight,
  Sparkles
} from "lucide-react";

interface Variant {
  id: string;
  colorName: string;
  sizeUs: string;
  product: {
    name: string;
  };
}

export default function RfidScanner({
  variants,
  mode,
  oldTagId = "",
  onSuccess
}: {
  variants?: Variant[];
  mode: 'assign' | 'replace';
  oldTagId?: string;
  onSuccess?: () => void;
}) {
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [detectedUid, setDetectedUid] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({
    type: 'idle',
    message: "Esperando aproximación de tag NFC..."
  });

  const filteredVariants = variants?.filter(v => {
    const search = searchTerm.toLowerCase();
    return v.product.name.toLowerCase().includes(search) ||
      v.colorName.toLowerCase().includes(search);
  }) || [];

  const selectedVariantObj = variants?.find(v => v.id === selectedVariant);

  // Normalization: clean up raw NFC serial number or barcode reader input
  const normalizeUid = (raw: string) => {
    let clean = raw.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
    if (clean.length < 24) {
      clean = clean.padEnd(24, '0');
    }
    return clean;
  };

  const handleTagDetected = (rawCode: string) => {
    if (mode === 'assign' && !selectedVariant) {
      alert("Por favor selecciona primero el modelo y talla de sneaker a vincular.");
      return;
    }

    const cleanEpc = normalizeUid(rawCode);
    setDetectedUid(cleanEpc);
    setFeedback({
      type: 'idle',
      message: "UID detectado. Verifica los datos antes de confirmar la vinculación."
    });
  };

  const startNfcScan = async () => {
    if (mode === 'assign' && !selectedVariant) {
      alert("Selecciona un modelo y talla antes de escanear.");
      return;
    }

    try {
      if (!('NDEFReader' in window)) {
        alert("Web NFC no está disponible en este navegador o sistema operativo. Utiliza el lector externo o introduce el UID de Hardware en el campo de texto.");
        return;
      }

      setFeedback({
        type: 'idle',
        message: "Acerca la etiqueta NFC (13.56 MHz) al reverso de tu dispositivo..."
      });

      const ndef = new (window as any).NDEFReader();
      await ndef.scan();

      ndef.addEventListener("reading", ({ serialNumber }: any) => {
        if (serialNumber) {
          handleTagDetected(serialNumber);
        }
      });

      ndef.addEventListener("readingerror", () => {
        setFeedback({
          type: 'error',
          message: "Error de lectura del tag NFC. Intenta nuevamente."
        });
      });
    } catch (error: any) {
      setFeedback({
        type: 'error',
        message: `Fallo de sensor NFC: ${error.message}`
      });
    }
  };

  const handleConfirmBinding = async () => {
    if (!detectedUid) return;

    setLoading(true);
    let res;
    if (mode === 'assign') {
      res = await assignNewRfidTag(selectedVariant, detectedUid);
    } else {
      res = await replaceRfidTag(oldTagId, detectedUid);
    }

    setLoading(false);

    if (res.success) {
      setFeedback({
        type: 'success',
        message: mode === 'assign' 
          ? "¡Vinculación confirmada con éxito! Pasaporte digital emitido."
          : "¡Tag reemplazado correctamente! La etiqueta anterior quedó invalidada."
      });
      setDetectedUid(null);
      if (mode === 'assign') {
        setSelectedVariant("");
      }
      if (onSuccess) onSuccess();
      setTimeout(() => {
        setFeedback({
          type: 'idle',
          message: "Esperando aproximación de tag NFC..."
        });
      }, 4500);
    } else {
      setFeedback({
        type: 'error',
        message: `Error al guardar: ${res.error}`
      });
    }
  };

  const handleDiscard = () => {
    setDetectedUid(null);
    setFeedback({
      type: 'idle',
      message: "Lectura descartada. Esperando nuevo tag NFC..."
    });
  };

  return (
    <div className="bg-[#0e0e0e] p-5 sm:p-6 rounded-2xl border border-[#222] shadow-xl relative overflow-hidden">
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#44c2cf] to-transparent opacity-60" />

      {/* Model Selection (Assign Mode) */}
      {mode === 'assign' && variants && (
        <div className="mb-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              1. Seleccionar Sneaker a Vincular
            </label>
            {selectedVariant && (
              <span className="text-[11px] text-[#44c2cf] flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Seleccionado
              </span>
            )}
          </div>

          <input
            type="text"
            placeholder="Filtrar por modelo o color..."
            className="w-full bg-black/70 border border-[#2a2a2a] rounded-lg px-3.5 py-2 text-white text-xs placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            className="w-full bg-black border border-[#333] rounded-lg p-2.5 text-white text-sm focus:border-[#44c2cf] focus:ring-1 focus:ring-[#44c2cf] focus:outline-none transition-all cursor-pointer"
            value={selectedVariant}
            onChange={(e) => {
              setSelectedVariant(e.target.value);
              setDetectedUid(null);
            }}
          >
            <option value="">-- {filteredVariants.length === 0 ? 'Sin resultados' : 'Elige un Sneaker'} --</option>
            {filteredVariants.map(v => (
              <option key={v.id} value={v.id} className="bg-[#111] py-1">
                {v.product.name} — Color: {v.colorName} — Talla: {v.sizeUs} US
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Two-Step Dynamic Registration Display */}
      <div className="space-y-4">
        {mode === 'assign' && (
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            2. Lectura y Confirmación Antifraude
          </div>
        )}

        {/* Dynamic Card State: Idle / Detected */}
        {detectedUid ? (
          /* Step 2: Tag Detected - Pending Confirmation */
          <div className="p-5 bg-gradient-to-b from-[#0d1e24] to-[#0a1114] border-2 border-[#44c2cf]/80 rounded-xl relative shadow-lg shadow-[#44c2cf]/10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#44c2cf]/20 text-[#44c2cf]">
                  <Cpu className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-full">
                    Tag NFC Detectado
                  </span>
                  <p className="text-xs text-gray-300 mt-0.5">Pendiente de confirmación</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDiscard}
                className="text-gray-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                title="Descartar lectura"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Display Detected UID */}
            <div className="bg-black/80 rounded-lg p-3.5 border border-[#44c2cf]/30 mb-3">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-1">
                UID de Hardware (Inmutable 13.56 MHz):
              </span>
              <div className="font-mono text-sm sm:text-base font-bold text-[#44c2cf] tracking-wider break-all select-all flex items-center justify-between">
                <span>{detectedUid}</span>
                <span className="text-[10px] text-gray-500 font-sans ml-2">NFC</span>
              </div>
            </div>

            {/* Target Product Summary */}
            {selectedVariantObj && (
              <div className="bg-black/40 rounded-lg p-3 border border-[#222] mb-4 text-xs">
                <span className="text-gray-400 block text-[10px] uppercase tracking-wider mb-0.5">Asignar a:</span>
                <p className="text-white font-semibold">{selectedVariantObj.product.name}</p>
                <p className="text-gray-400">Color: {selectedVariantObj.colorName} • Talla: {selectedVariantObj.sizeUs} US</p>
              </div>
            )}

            {/* Antifraud Alert */}
            <div className="flex items-start gap-2 text-[11px] text-amber-300/90 bg-amber-950/20 border border-amber-500/20 rounded-lg p-2.5 mb-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
              <span>Verifica que el UID corresponda al calzado físico antes de autorizar. Evita registrar tarjetas bancarias o tags ajenos.</span>
            </div>

            {/* Confirmation Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleConfirmBinding}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-black bg-[#44c2cf] hover:bg-[#5ce1ee] transition-all shadow-md shadow-[#44c2cf]/20 active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                    <span>Guardando en Pasaporte...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Confirmar Vinculación</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDiscard}
                disabled={loading}
                className="py-3 px-4 rounded-xl text-xs font-semibold text-gray-400 hover:text-white bg-[#1a1a1a] hover:bg-[#252525] border border-[#333] transition-colors"
              >
                Descartar
              </button>
            </div>
          </div>
        ) : (
          /* Step 1: Idle - Waiting for NFC Tag */
          <div className="flex flex-col items-center justify-center p-6 bg-black/60 border border-dashed border-[#2a2a2a] rounded-xl relative group">
            <div className="relative mb-3">
              <div className="absolute inset-0 bg-[#44c2cf]/10 rounded-full blur-xl group-hover:bg-[#44c2cf]/20 transition-all" />
              <div className="p-3.5 bg-[#141414] rounded-full border border-[#2a2a2a] relative">
                <SmartphoneNfc className={`w-10 h-10 ${loading ? 'text-yellow-500 animate-pulse' : 'text-[#44c2cf]'}`} />
              </div>
            </div>

            <p className="text-gray-300 font-mono text-xs text-center max-w-xs mb-1 font-medium">
              {feedback.type === 'error' ? (
                <span className="text-red-400">{feedback.message}</span>
              ) : feedback.type === 'success' ? (
                <span className="text-emerald-400 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {feedback.message}
                </span>
              ) : (
                <span>{feedback.message}</span>
              )}
            </p>

            <span className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">
              Lectura NFC 13.56 MHz
            </span>
          </div>
        )}

        {/* Action Button: Web NFC Scan */}
        {!detectedUid && (
          <button
            type="button"
            onClick={startNfcScan}
            disabled={loading || (mode === 'assign' && !selectedVariant)}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-sm text-xs sm:text-sm font-bold text-black bg-[#44c2cf] hover:bg-[#5ce1ee] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <SmartphoneNfc className="w-4 h-4" />
            {mode === 'assign' ? 'Escanear con Celular (NFC)' : 'Escanear Nuevo Tag NFC'}
          </button>
        )}

        {/* Hardware Reader / Manual Fallback Input */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#44c2cf]' : 'text-gray-500'}`} />
          </div>
          <input
            type="text"
            placeholder="O ingresa / escanea UID de Hardware aquí..."
            className="w-full bg-black border border-[#2a2a2a] rounded-xl py-2.5 pl-9 pr-3 text-white text-xs font-mono placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none transition-colors disabled:opacity-40"
            disabled={loading || (mode === 'assign' && !selectedVariant)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.currentTarget.value) {
                e.preventDefault();
                handleTagDetected(e.currentTarget.value);
                e.currentTarget.value = '';
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
