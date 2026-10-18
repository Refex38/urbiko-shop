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
    <div className="card-urbiko p-3.5 sm:p-6 rounded-sm relative overflow-hidden w-full max-w-full min-w-0">
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#44c2cf] to-transparent opacity-60" />

      {/* Model Selection (Assign Mode) */}
      {mode === 'assign' && variants && (
        <div className="mb-5 space-y-2.5 w-full max-w-full min-w-0">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400 truncate">
              1. Seleccionar Sneaker a Vincular
            </label>
            {selectedVariant && (
              <span className="text-[11px] font-mono text-[#44c2cf] flex items-center gap-1 uppercase tracking-wider shrink-0 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Listo
              </span>
            )}
          </div>

          <input
            type="text"
            placeholder="Filtrar por modelo o color..."
            className="w-full max-w-full min-w-0 bg-[#050505] border border-[#262626] rounded-sm px-3 py-2 text-white text-xs font-mono placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none transition-colors box-border"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            className="w-full max-w-full min-w-0 bg-[#050505] border border-[#262626] rounded-sm p-2.5 text-white text-xs font-mono focus:border-[#44c2cf] focus:outline-none transition-all cursor-pointer truncate box-border"
            value={selectedVariant}
            onChange={(e) => {
              setSelectedVariant(e.target.value);
              setDetectedUid(null);
            }}
          >
            <option value="">-- {filteredVariants.length === 0 ? 'Sin resultados' : 'Elige un Sneaker'} --</option>
            {filteredVariants.map(v => (
              <option key={v.id} value={v.id} className="bg-[#111] py-1 text-xs">
                {v.product.name} — Color: {v.colorName} — Talla: {v.sizeUs} US
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Two-Step Dynamic Registration Display */}
      <div className="space-y-4 w-full max-w-full min-w-0">
        {mode === 'assign' && (
          <div className="text-xs font-mono uppercase tracking-wider text-gray-400">
            2. Lectura y Confirmación Antifraude
          </div>
        )}

        {/* Dynamic Card State: Idle / Detected */}
        {detectedUid ? (
          /* Step 2: Tag Detected - Pending Confirmation */
          <div className="p-3.5 sm:p-5 card-urbiko rounded-sm border-2 border-[#44c2cf]/60 relative shadow-[0_0_20px_rgba(68,194,207,0.15)] animate-in fade-in zoom-in-95 duration-200 w-full max-w-full min-w-0 overflow-hidden">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-2 rounded-sm bg-[#44c2cf]/20 text-[#44c2cf] shrink-0">
                  <Cpu className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-sm border border-[#44c2cf]/30 inline-block truncate">
                    Tag NFC Detectado
                  </span>
                  <p className="text-xs font-mono text-gray-300 mt-0.5 truncate">Pendiente de confirmación</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDiscard}
                className="text-gray-400 hover:text-red-400 p-1.5 rounded-sm hover:bg-white/5 transition-colors shrink-0"
                title="Descartar lectura"
              >
                <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Display Detected UID */}
            <div className="bg-[#050505] rounded-sm p-3 border border-[#262626] mb-3 w-full max-w-full overflow-hidden">
              <span className="text-[10px] font-mono uppercase font-bold text-gray-400 tracking-wider block mb-1">
                UID de Hardware (Inmutable 13.56 MHz):
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold text-[#44c2cf] tracking-wider break-all select-all flex flex-col sm:flex-row sm:items-center justify-between gap-1 w-full max-w-full">
                <span className="break-all">{detectedUid}</span>
                <span className="text-[10px] text-[#44c2cf] font-mono self-start sm:self-auto shrink-0 px-1.5 py-0.5 rounded-sm bg-[#44c2cf]/10 border border-[#44c2cf]/20 font-bold">NFC</span>
              </div>
            </div>

            {/* Target Product Summary */}
            {selectedVariantObj && (
              <div className="bg-[#0a0a0a] rounded-sm p-3 border border-[#262626] mb-3 text-xs font-mono w-full max-w-full overflow-hidden">
                <span className="text-gray-500 block text-[10px] uppercase tracking-wider mb-0.5">Asignar a:</span>
                <p className="text-white font-heading font-bold uppercase tracking-wide break-words">{selectedVariantObj.product.name}</p>
                <p className="text-gray-400 text-[11px] mt-0.5 break-words">Color: {selectedVariantObj.colorName} • Talla: {selectedVariantObj.sizeUs} US</p>
              </div>
            )}

            {/* Antifraud Alert */}
            <div className="flex items-start gap-2 text-[11px] font-mono text-amber-300/90 bg-amber-950/20 border-l-2 border-amber-500 rounded-sm p-2.5 mb-4 w-full max-w-full break-words">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span className="break-words">Verifica que el UID corresponda al calzado físico antes de autorizar. Evita registrar tarjetas bancarias o tags ajenos.</span>
            </div>

            {/* Confirmation Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-full">
              <button
                type="button"
                onClick={handleConfirmBinding}
                disabled={loading}
                className="btn-primary flex-1 py-2.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 truncate"
              >
                {loading ? (
                  <>
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Confirmar Vinculación</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDiscard}
                disabled={loading}
                className="btn-secondary py-2.5 px-4 rounded-sm text-xs font-mono uppercase tracking-wider shrink-0"
              >
                Descartar
              </button>
            </div>
          </div>
        ) : (
          /* Step 1: Idle - Waiting for NFC Tag */
          <div className="flex flex-col items-center justify-center p-6 bg-[#050505] border border-dashed border-[#262626] rounded-sm relative group w-full max-w-full overflow-hidden">
            <div className="relative mb-3">
              <div className="absolute inset-0 bg-[#44c2cf]/10 rounded-full blur-xl group-hover:bg-[#44c2cf]/20 transition-all" />
              <div className="p-3 bg-[#111] rounded-sm border border-[#262626] relative">
                <SmartphoneNfc className={`w-8 h-8 sm:w-10 sm:h-10 ${loading ? 'text-amber-400 animate-pulse' : 'text-[#44c2cf]'}`} />
              </div>
            </div>

            <p className="text-gray-300 font-mono text-xs text-center max-w-xs mb-1 font-medium break-words">
              {feedback.type === 'error' ? (
                <span className="text-red-400">{feedback.message}</span>
              ) : feedback.type === 'success' ? (
                <span className="text-emerald-400 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {feedback.message}
                </span>
              ) : (
                <span>{feedback.message}</span>
              )}
            </p>

            <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mt-1">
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
            className="btn-primary w-full py-3 px-4 rounded-sm text-xs font-mono uppercase tracking-widest flex items-center justify-center gap-2 truncate"
          >
            <SmartphoneNfc className="w-4 h-4 shrink-0" />
            <span className="truncate">{mode === 'assign' ? 'Escanear con Celular (NFC)' : 'Escanear Nuevo Tag NFC'}</span>
          </button>
        )}

        {/* Hardware Reader / Manual Fallback Input */}
        <div className="relative w-full max-w-full min-w-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#44c2cf]' : 'text-gray-500'}`} />
          </div>
          <input
            type="text"
            placeholder="O ingresa / escanea UID de Hardware aquí..."
            className="w-full max-w-full min-w-0 bg-[#050505] border border-[#262626] rounded-sm py-2.5 pl-9 pr-3 text-white text-xs font-mono placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none transition-colors disabled:opacity-40 box-border truncate"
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
