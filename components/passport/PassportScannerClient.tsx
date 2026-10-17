"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  SmartphoneNfc, 
  Search, 
  ShieldCheck, 
  Sparkles, 
  Radio, 
  Lock, 
  ArrowRight,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

export default function PassportScannerClient() {
  const router = useRouter();
  const [manualUid, setManualUid] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<string | null>(null);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualUid.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
    if (!clean) {
      setErrorMessage("Por favor ingresa un UID hexadecimal válido.");
      return;
    }
    setErrorMessage(null);
    router.push(`/passport/${clean}`);
  };

  const startNfcScan = async () => {
    setErrorMessage(null);
    setScanStatus(null);

    if (!('NDEFReader' in window)) {
      setErrorMessage(
        "Web NFC no está habilitado directamente en este navegador. Si estás en iPhone o computadora de escritorio, puedes escribir el UID de tu tarjeta física en el campo de abajo."
      );
      return;
    }

    try {
      setIsScanning(true);
      setScanStatus("Listo. Acerca la tarjeta física NFC de tu par a la antena de tu dispositivo...");

      const ndef = new (window as any).NDEFReader();
      await ndef.scan();

      ndef.addEventListener("reading", ({ serialNumber }: any) => {
        if (serialNumber) {
          const clean = serialNumber.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
          setScanStatus(`¡Tarjeta física detectada! Cargando pasaporte...`);
          setTimeout(() => {
            router.push(`/passport/${clean}`);
          }, 400);
        }
      });

      ndef.addEventListener("readingerror", () => {
        setErrorMessage("Error de lectura NFC. Por favor mantén la tarjeta firme cerca del sensor.");
        setIsScanning(false);
      });
    } catch (err: any) {
      setIsScanning(false);
      setScanStatus(null);
      setErrorMessage(`No se pudo iniciar el lector NFC: ${err.message || 'Permiso denegado'}`);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-12">
      {/* Scanner Main Card */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0f0f0f] border border-[#222] shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 sm:p-10 lg:p-12">
        {/* Subtle Ambient Background Glow */}
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#44c2cf]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Top Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#44c2cf]/10 border border-[#44c2cf]/30 text-[#44c2cf] text-xs font-bold uppercase tracking-wider mb-6">
            <Radio className="w-3.5 h-3.5 animate-pulse text-[#44c2cf]" />
            Lector de Tarjetas Físicas Urbiko
          </div>

          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-4 max-w-xl">
            Escanea tu Tarjeta Oficial de Autenticidad
          </h2>
          <p className="text-sm sm:text-base text-gray-400 max-w-lg mb-8">
            Acerca la tarjeta inteligente NFC que recibiste al comprar tus sneakers para consultar su pasaporte digital inmutable, historial de pedidos y características oficiales.
          </p>

          {/* Interactive NFC Scan Button */}
          <div className="w-full max-w-md mb-8">
            <button
              type="button"
              onClick={startNfcScan}
              disabled={isScanning}
              className={`w-full group relative overflow-hidden py-5 px-6 rounded-2xl font-bold text-base transition-all duration-300 flex items-center justify-center gap-3 shadow-xl ${
                isScanning
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                  : 'bg-gradient-to-r from-[#44c2cf] to-cyan-400 text-black hover:opacity-95 hover:shadow-[0_0_25px_rgba(68,194,207,0.4)] active:scale-[0.99]'
              }`}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
                  <span>Esperando aproximación NFC...</span>
                </>
              ) : (
                <>
                  <SmartphoneNfc className="w-6 h-6 text-black group-hover:scale-110 transition-transform" />
                  <span>Escanear Tarjeta NFC</span>
                </>
              )}
            </button>

            {/* Scanning Status Feedback */}
            <AnimatePresence>
              {scanStatus && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 p-3 bg-emerald-950/40 border border-emerald-800/40 rounded-xl text-xs sm:text-sm text-emerald-300 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 animate-pulse" />
                  <span>{scanStatus}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Feedback */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 p-3 bg-red-950/40 border border-red-800/40 rounded-xl text-xs sm:text-sm text-red-300 flex items-start text-left gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Divider */}
          <div className="w-full max-w-md flex items-center gap-4 my-2 mb-8">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#2a2a2a]" />
            <span className="text-xs font-semibold uppercase text-gray-500 tracking-wider">
              O ingresa el código manual
            </span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#2a2a2a]" />
          </div>

          {/* Manual Input Form */}
          <form onSubmit={handleManualSubmit} className="w-full max-w-md">
            <div className="relative flex items-center">
              <input
                type="text"
                value={manualUid}
                onChange={(e) => setManualUid(e.target.value.toUpperCase())}
                placeholder="Ej. EA9E9F07A17AAFA77D57D7C8"
                className="w-full bg-[#161616] border border-[#2b2b2b] focus:border-[#44c2cf] focus:ring-1 focus:ring-[#44c2cf] text-white placeholder-gray-600 px-4 py-3.5 pr-32 rounded-xl text-sm font-mono tracking-wider transition-colors outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-[#222] hover:bg-[#2e2e2e] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-[#333]"
              >
                <span>Consultar</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#44c2cf]" />
              </button>
            </div>
            <p className="text-[11px] text-gray-500 mt-2 text-center">
              El UID de 13.56 MHz viene grabado e impreso en el reverso de tu tarjeta física.
            </p>
          </form>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-[#1f1f1f] flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[#44c2cf]/10 border border-[#44c2cf]/20 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6 text-[#44c2cf]" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Autenticidad Criptográfica</h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Cada chip NFC almacena un identificador inmutable grabado de fábrica. Imposible de clonar o duplicar por terceros.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-[#1a1a1a] flex items-center gap-2 text-[11px] text-[#44c2cf] font-mono">
            <Lock className="w-3.5 h-3.5" />
            <span>NFC HF 13.56 MHz Homologado</span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-[#1f1f1f] flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Trazabilidad de Pedidos</h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Tu tarjeta se vincula directamente a tu pedido de compra. Podrás consultar la fecha oficial de adquisición y si tu par es 100% Nuevo o Trade-In.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-[#1a1a1a] flex items-center gap-2 text-[11px] text-purple-400 font-mono">
            <Search className="w-3.5 h-3.5" />
            <span>Historial de Compras Vinculado</span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-[#1f1f1f] flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Privacidad y Antifraude</h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              El pasaporte digital muestra únicamente metadatos de autenticidad y características del calzado, protegiendo tus datos personales sensibles.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-[#1a1a1a] flex items-center gap-2 text-[11px] text-emerald-400 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Datos Personales Blindados</span>
          </div>
        </div>
      </div>

      {/* Guide Note */}
      <div className="p-5 rounded-2xl bg-[#141414] border border-[#222] flex items-start gap-4">
        <HelpCircle className="w-5 h-5 text-[#44c2cf] flex-shrink-0 mt-0.5" />
        <div className="text-xs text-gray-400 space-y-1">
          <p className="font-semibold text-white">¿Cómo escanear en tu dispositivo móvil?</p>
          <p>
            En dispositivos Android con Google Chrome, simplemente presiona el botón "Escanear Tarjeta NFC" y acerca la tarjeta física a la parte posterior de tu teléfono. En dispositivos iOS (iPhone), puedes escanear el tag directamente con la antena superior o escribir el UID impreso en la tarjeta.
          </p>
        </div>
      </div>
    </div>
  );
}
