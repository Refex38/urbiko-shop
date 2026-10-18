"use client";

import { useState } from "react";
import Link from "next/link";
import { verifyRfidTag } from "@/app/actions/rfid";
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  SmartphoneNfc, 
  RefreshCcw, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Tag, 
  Calendar, 
  UserCheck, 
  Cpu, 
  Sparkles,
  Search,
  RotateCcw,
  PackagePlus
} from "lucide-react";

export default function RfidVerifier({ sampleTags = [] }: { sampleTags?: any[] }) {
  const [verifying, setVerifying] = useState(false);
  const [scannedUid, setScannedUid] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [result, setResult] = useState<{
    status: 'idle' | 'valid' | 'counterfeit' | 'revoked' | 'error';
    data?: any;
    message?: string;
  }>({ status: 'idle' });

  const executeVerification = async (uidToVerify: string) => {
    if (!uidToVerify.trim()) return;

    setVerifying(true);
    setScannedUid(uidToVerify.trim().toUpperCase());
    setResult({ status: 'idle' });

    try {
      const res = await verifyRfidTag(uidToVerify);
      if (!res.success) {
        setResult({
          status: 'error',
          message: res.error || "Error al verificar UID"
        });
      } else if (res.status === 'valid') {
        setResult({
          status: 'valid',
          data: res,
          message: res.message
        });
      } else if (res.status === 'revoked') {
        setResult({
          status: 'revoked',
          data: res,
          message: res.message
        });
      } else {
        setResult({
          status: 'counterfeit',
          data: res,
          message: res.message
        });
      }
    } catch (err: any) {
      setResult({
        status: 'error',
        message: err.message || "Error inesperado durante la verificación"
      });
    } finally {
      setVerifying(false);
    }
  };

  const startNfcScan = async () => {
    try {
      if (!('NDEFReader' in window)) {
        alert("Web NFC no está soportado en este dispositivo/navegador. Usa un lector externo USB o ingresa el UID en el campo inferior.");
        return;
      }

      setResult({
        status: 'idle',
        message: "Acerca el calzado con chip NFC al dispositivo..."
      });

      const ndef = new (window as any).NDEFReader();
      await ndef.scan();

      ndef.addEventListener("reading", ({ serialNumber }: any) => {
        if (serialNumber) {
          executeVerification(serialNumber);
        }
      });
    } catch (error: any) {
      setResult({
        status: 'error',
        message: `Error al iniciar Web NFC: ${error.message}`
      });
    }
  };

  const resetVerification = () => {
    setResult({ status: 'idle' });
    setScannedUid("");
    setManualInput("");
  };

  const formatDate = (dateVal?: any) => {
    if (!dateVal) return "Fecha no disponible";
    let str = typeof dateVal === 'object' && dateVal !== null && 'epochMilliseconds' in dateVal
      ? new Date(Number(dateVal.epochMilliseconds)).toISOString()
      : typeof dateVal?.toISOString === 'function'
      ? dateVal.toISOString()
      : typeof dateVal?.toString === 'function' && dateVal.toString() !== '[object Object]'
      ? dateVal.toString()
      : String(dateVal);
    const date = new Date(str);
    if (isNaN(date.getTime())) return "Fecha no disponible";
    return date.toLocaleDateString("es-MX", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  };

  // Sample UIDs for demo/testing simulation
  const validSampleTag = sampleTags.find(t => t.status === 'active')?.epc || "EA9E9F07A17AAFA77D57D7C8";
  const revokedSampleTag = sampleTags.find(t => t.status === 'lost' || t.status === 'deactivated')?.epc || "43C8C9050000000000000000";
  const fakeSampleTag = "FA999999B0B0C0C0D0D00000";

  return (
    <div className="card-urbiko p-5 sm:p-6 rounded-sm relative overflow-hidden">
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-60" />

      <div className="mb-5 border-b border-[#262626] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-sm bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-heading font-extrabold uppercase tracking-wider text-white">Escáner Inverso de Autenticidad</h3>
            <p className="text-xs font-mono text-gray-400">Módulo de Trade-In, Devoluciones y Auditoría Antifraude</p>
          </div>
        </div>
      </div>

      {/* STATE 1: Idle or Verifying */}
      {result.status === 'idle' && (
        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center p-6 sm:p-8 bg-[#050505] border border-dashed border-[#262626] rounded-sm relative group">
            <div className="relative mb-4">
              <div className={`absolute inset-0 rounded-full blur-xl transition-all ${
                verifying ? 'bg-emerald-500/30 animate-pulse' : 'bg-emerald-500/10 group-hover:bg-emerald-500/20'
              }`} />
              <div className="p-3.5 bg-[#111] rounded-sm border border-[#262626] relative">
                <SmartphoneNfc className={`w-10 h-10 sm:w-12 sm:h-12 ${verifying ? 'text-emerald-400 animate-spin' : 'text-emerald-500'}`} />
              </div>
            </div>

            <p className="text-gray-300 font-mono text-xs sm:text-sm text-center max-w-xs font-medium mb-1">
              {verifying ? (
                <span className="text-emerald-400 animate-pulse">Verificando registro digital...</span>
              ) : (
                "Acerca el calzado al sensor NFC o ingresa su UID"
              )}
            </p>
            <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
              Inspección de Hardware (13.56 MHz)
            </span>
          </div>

          {/* Web NFC button */}
          <button
            type="button"
            onClick={startNfcScan}
            disabled={verifying}
            className="w-full btn-primary py-3 px-4 rounded-sm text-xs font-mono uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <SmartphoneNfc className="w-4 h-4" />
            Escanear con Celular (NFC Inverso)
          </button>

          {/* Manual / Hardware reader input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-3.5 h-3.5 text-gray-500" />
            </div>
            <input
              type="text"
              placeholder="O ingresa / escanea UID de Hardware con lector USB..."
              className="w-full bg-[#050505] border border-[#262626] rounded-sm py-2.5 pl-9 pr-3 text-white text-xs font-mono placeholder-gray-500 focus:border-emerald-500 focus:outline-none transition-colors"
              value={manualInput}
              disabled={verifying}
              onChange={(e) => setManualInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value) {
                  e.preventDefault();
                  executeVerification(e.currentTarget.value);
                }
              }}
            />
          </div>

          {/* Quick Test Simulator for Testing & Evaluation */}
          <div className="pt-3 border-t border-[#262626]">
            <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-wider block mb-2">
              Simulador de Pruebas Antifraude (Trade-In):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => executeVerification(validSampleTag)}
                disabled={verifying}
                className="p-2.5 bg-emerald-950/20 hover:bg-emerald-900/30 border border-emerald-500/30 rounded-sm text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-bold mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tag Válido</span>
                </div>
                <p className="text-[10px] text-gray-400 truncate font-mono">Air Max Activo</p>
              </button>

              <button
                type="button"
                onClick={() => executeVerification(fakeSampleTag)}
                disabled={verifying}
                className="p-2.5 bg-red-950/20 hover:bg-red-900/30 border border-red-500/30 rounded-sm text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-red-400 text-xs font-mono font-bold mb-0.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Tag Falso</span>
                </div>
                <p className="text-[10px] text-gray-400 truncate font-mono">No Registrado</p>
              </button>

              <button
                type="button"
                onClick={() => executeVerification(revokedSampleTag)}
                disabled={verifying}
                className="p-2.5 bg-amber-950/20 hover:bg-amber-900/30 border border-amber-500/30 rounded-sm text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-amber-400 text-xs font-mono font-bold mb-0.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Tag Revocado</span>
                </div>
                <p className="text-[10px] text-gray-400 truncate font-mono">Lista Negra</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATE 2: VALID (Authentic Sneaker) */}
      {result.status === 'valid' && (
        <div className="p-4 sm:p-5 card-urbiko rounded-sm border-2 border-emerald-500 relative shadow-[0_0_20px_rgba(16,185,129,0.15)] animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start justify-between gap-3 mb-4 border-b border-[#262626] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-sm bg-emerald-500 text-black">
                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-sm border border-emerald-500/30">
                  Certificado Válido
                </span>
                <h4 className="text-base sm:text-lg font-heading font-extrabold uppercase tracking-wide text-white mt-1">
                  Producto 100% Auténtico
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={resetVerification}
              className="text-gray-400 hover:text-white p-1.5 rounded-sm hover:bg-white/5 transition-colors"
              title="Nueva verificación"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 mb-5">
            {/* Sneaker Spec Box */}
            <div className="bg-[#050505] rounded-sm p-3.5 border border-emerald-500/30">
              <span className="text-[10px] font-mono uppercase font-bold text-gray-400 tracking-wider block mb-1">
                Calzado Certificado:
              </span>
              <p className="text-white font-heading font-bold text-sm sm:text-base uppercase tracking-wide">
                {result.data?.product?.name}
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-mono text-gray-300 mt-1">
                <span>Color: <strong className="text-white">{result.data?.product?.colorName}</strong></span>
                <span>•</span>
                <span>Talla: <strong className="text-white">{result.data?.product?.sizeUs} US</strong></span>
                <span>•</span>
                <span>S/N: <strong className="text-emerald-400 font-mono">{result.data?.product?.serialNumber}</strong></span>
              </div>
            </div>

            {/* Traceability Meta */}
            <div className="bg-[#0a0a0a] rounded-sm p-3 border border-[#262626] space-y-2 text-xs font-mono">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-gray-300 gap-1">
                <span className="text-gray-500 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" /> UID de Hardware:
                </span>
                <span className="font-mono text-emerald-400 font-bold break-all text-[11px]">
                  {result.data?.tag?.epc}
                </span>
              </div>

              <div className="flex justify-between text-gray-300">
                <span className="text-gray-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" /> Vinculación:
                </span>
                <span>{formatDate(result.data?.tag?.assignedAt)}</span>
              </div>

              <div className="flex justify-between text-gray-300">
                <span className="text-gray-500 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-gray-400" /> Autorizado por:
                </span>
                <span className="text-white font-medium">{result.data?.tag?.adminName}</span>
              </div>
            </div>

            {/* Trade-In Decision Banner & Action */}
            <div className="p-3.5 bg-emerald-500/10 border-l-2 border-emerald-500 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-emerald-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span><strong>Apto para Trade-In:</strong> Pasaporte digital vigente sin reportes de siniestro.</span>
              </div>
              <Link
                href={`/admin/catalog/products/new?tradeIn=true&epc=${result.data?.tag?.epc || ''}&name=${encodeURIComponent(result.data?.product?.name || '')}&color=${encodeURIComponent(result.data?.product?.colorName || '')}&size=${encodeURIComponent(result.data?.product?.sizeUs || '')}&serial=${encodeURIComponent(result.data?.product?.serialNumber || '')}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] rounded-sm transition-all uppercase tracking-wider font-mono shadow-[0_0_15px_rgba(245,158,11,0.2)] shrink-0"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Catalogar como Trade-In
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={resetVerification}
            className="w-full btn-primary py-2.5 px-4 rounded-sm text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Escanear Otro Calzado
          </button>
        </div>
      )}

      {/* STATE 3: COUNTERFEIT (UID Not in DB) */}
      {result.status === 'counterfeit' && (
        <div className="p-4 sm:p-5 card-urbiko rounded-sm border-2 border-red-500 relative shadow-[0_0_20px_rgba(239,68,68,0.15)] animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start justify-between gap-3 mb-4 border-b border-[#262626] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-sm bg-red-600 text-white">
                <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-400 bg-red-500/10 px-2 py-0.5 rounded-sm border border-red-500/30">
                  Alerta Antifraude
                </span>
                <h4 className="text-base sm:text-lg font-heading font-extrabold uppercase tracking-wide text-white mt-1">
                  Posible Falsificación
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={resetVerification}
              className="text-gray-400 hover:text-white p-1.5 rounded-sm hover:bg-white/5 transition-colors"
              title="Nueva verificación"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 mb-5">
            <div className="bg-[#050505] rounded-sm p-3.5 border border-red-500/40">
              <span className="text-[10px] font-mono uppercase font-bold text-gray-400 tracking-wider block mb-1">
                UID de Hardware Escaneado:
              </span>
              <p className="font-mono text-xs sm:text-sm text-red-400 font-bold break-all">
                {scannedUid}
              </p>
            </div>

            <div className="p-3 bg-red-950/40 border-l-2 border-red-500 rounded-sm text-xs font-mono text-red-200 space-y-1.5">
              <p className="font-semibold text-red-300">
                El UID de hardware no coincide con ningún registro oficial emitido por Urbiko.
              </p>
              <p className="text-gray-400 text-[11px]">
                Riesgo crítico de réplica no autorizada, tag adulterado o falsificación externa.
              </p>
            </div>

            <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-sm flex items-start gap-2 text-xs font-mono text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span><strong>Recomendación Trade-In:</strong> Rechazar inmediatamente la recepción de este producto.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={resetVerification}
            className="w-full bg-red-600 hover:bg-red-500 text-white font-mono uppercase tracking-wider py-2.5 px-4 rounded-sm text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Escanear Otro Calzado
          </button>
        </div>
      )}

      {/* STATE 4: REVOKED / BLACKLIST */}
      {result.status === 'revoked' && (
        <div className="p-4 sm:p-5 card-urbiko rounded-sm border-2 border-amber-500 relative shadow-[0_0_20px_rgba(245,158,11,0.15)] animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start justify-between gap-3 mb-4 border-b border-[#262626] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-sm bg-amber-500 text-black">
                <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-sm border border-amber-500/30">
                  Tag en Lista Negra
                </span>
                <h4 className="text-base sm:text-lg font-heading font-extrabold uppercase tracking-wide text-white mt-1">
                  Tag Revocado por Siniestro
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={resetVerification}
              className="text-gray-400 hover:text-white p-1.5 rounded-sm hover:bg-white/5 transition-colors"
              title="Nueva verificación"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 mb-5">
            <div className="bg-[#050505] rounded-sm p-3.5 border border-amber-500/40">
              <span className="text-[10px] font-mono uppercase font-bold text-gray-400 tracking-wider block mb-1">
                Calzado Original Asociado:
              </span>
              <p className="text-white font-heading font-bold text-sm uppercase">
                {result.data?.product?.name}
              </p>
              <p className="text-xs font-mono text-gray-400 mt-0.5">
                Talla: {result.data?.product?.sizeUs} US • Color: {result.data?.product?.colorName} • S/N: {result.data?.product?.serialNumber}
              </p>
            </div>

            <div className="bg-[#0a0a0a] rounded-sm p-3 border border-[#262626] space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-gray-500">UID Hardware:</span>
                <span className="font-mono text-amber-400 font-bold">{result.data?.tag?.epc}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Motivo:</span>
                <span className="text-red-400 font-semibold">{result.data?.tag?.reason}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Fecha Baja:</span>
                <span className="text-gray-300">{formatDate(result.data?.tag?.deactivatedAt)}</span>
              </div>
            </div>

            <div className="p-3 bg-red-950/40 border-l-2 border-red-500 rounded-sm flex items-start gap-2 text-xs font-mono text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span><strong>ALERTA DE ROBO / EXTRAVÍO:</strong> Calzado reportado en lista negra. Rechazar pago o recompra en Trade-In.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={resetVerification}
            className="w-full bg-amber-400 hover:bg-amber-300 text-black font-mono uppercase tracking-wider py-2.5 px-4 rounded-sm text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Escanear Otro Calzado
          </button>
        </div>
      )}

      {/* STATE 5: ERROR */}
      {result.status === 'error' && (
        <div className="p-4 bg-red-950/20 border-l-2 border-red-500 rounded-sm text-center space-y-3 font-mono">
          <XCircle className="w-6 h-6 text-red-400 mx-auto" />
          <p className="text-xs text-red-300">{result.message}</p>
          <button
            type="button"
            onClick={resetVerification}
            className="btn-secondary py-2 px-4 rounded-sm text-xs font-mono uppercase tracking-wider"
          >
            Intentar de Nuevo
          </button>
        </div>
      )}
    </div>
  );
}
