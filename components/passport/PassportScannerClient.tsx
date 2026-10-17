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
  RefreshCw,
  Cpu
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
          }, 350);
        }
      });

      ndef.addEventListener("readingerror", () => {
        setErrorMessage("Error de lectura NFC. Mantén la tarjeta firme sobre la antena del dispositivo.");
        setIsScanning(false);
      });
    } catch (err: any) {
      setIsScanning(false);
      setScanStatus(null);
      setErrorMessage(`No se pudo iniciar el lector NFC: ${err.message || 'Permiso denegado'}`);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-10">
      {/* Header Section */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#121212] border border-[#262626] rounded-sm text-xs font-mono font-semibold text-[#44c2cf] uppercase tracking-wider mb-2">
          <Radio className="w-3.5 h-3.5 animate-pulse text-[#44c2cf]" />
          <span>Módulo Oficial de Verificación NFC</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white font-heading uppercase tracking-wider">
          Pasaporte Digital
        </h1>
        <p className="text-sm sm:text-base text-gray-400 max-w-xl mx-auto">
          Consulta la autenticidad criptográfica, historial de pedidos y características oficiales del par asociado a tu tarjeta inteligente.
        </p>
      </div>

      {/* Main Scanner Box - Sharp Urbiko Card */}
      <div className="card-urbiko p-6 sm:p-10 relative overflow-hidden">
        {/* Subtle cyber background grid accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#44c2cf]/5 pointer-events-none blur-2xl" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Animated NFC Antenna Graphic */}
          <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
            <div className="absolute inset-0 border border-[#262626] rounded-sm rotate-45" />
            <div className="absolute inset-2 border border-[#44c2cf]/30 rounded-sm -rotate-45" />
            <div className="w-16 h-16 bg-[#0a0a0a] border border-[#44c2cf]/50 rounded-sm flex items-center justify-center shadow-[0_0_20px_#44c2cf26]">
              <SmartphoneNfc className="w-8 h-8 text-[#44c2cf]" />
            </div>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-white font-heading uppercase tracking-wide mb-2">
            Escanear Tarjeta Física
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md mb-8">
            Coloca tu tarjeta NFC en la antena de tu smartphone o lector USB para abrir instantáneamente la ficha técnica inmutable.
          </p>

          {/* Action Button: Styled strictly with btn-primary / sharp aesthetic */}
          <div className="w-full max-w-md space-y-3">
            <button
              type="button"
              onClick={startNfcScan}
              disabled={isScanning}
              className={`w-full py-3.5 px-6 rounded-sm font-heading text-xs sm:text-sm uppercase tracking-wider font-bold transition-all duration-300 flex items-center justify-center gap-2.5 ${
                isScanning
                  ? 'bg-[#1a1a1a] text-[#44c2cf] border border-[#44c2cf]/40'
                  : 'btn-primary'
              }`}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#44c2cf]" />
                  <span>Aproxima tu tarjeta NFC al dispositivo...</span>
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4 text-black" />
                  <span>Escanear Tarjeta NFC</span>
                </>
              )}
            </button>

            {/* Status notification */}
            <AnimatePresence>
              {scanStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3 bg-[#0a0a0a] border border-[#44c2cf]/40 rounded-sm text-xs font-mono text-[#44c2cf] flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#44c2cf] flex-shrink-0 animate-pulse" />
                  <span>{scanStatus}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error notification */}
            <AnimatePresence>
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3 bg-[#140a0a] border border-red-900/50 rounded-sm text-xs text-red-300 flex items-start text-left gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Divider */}
          <div className="w-full max-w-md flex items-center gap-4 my-8">
            <div className="h-px flex-1 bg-[#262626]" />
            <span className="text-[10px] font-mono uppercase text-gray-500 tracking-wider">
              O ingresa el código manual
            </span>
            <div className="h-px flex-1 bg-[#262626]" />
          </div>

          {/* Manual Input Form */}
          <form onSubmit={handleManualSubmit} className="w-full max-w-md">
            <div className="relative flex items-center">
              <input
                type="text"
                value={manualUid}
                onChange={(e) => setManualUid(e.target.value.toUpperCase())}
                placeholder="EJ. EA9E9F07A17AAFA77D57D7C8"
                className="w-full bg-[#0a0a0a] border border-[#262626] focus:border-[#44c2cf] text-white placeholder-gray-600 px-4 py-3 pr-28 rounded-sm text-xs font-mono tracking-wider transition-colors outline-none"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-4 bg-[#1a1a1a] hover:bg-[#222] text-white text-xs font-heading uppercase tracking-wider font-semibold rounded-sm transition-colors flex items-center gap-1.5 border border-[#333]"
              >
                <span>Consultar</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#44c2cf]" />
              </button>
            </div>
            <p className="text-[11px] text-gray-500 mt-2 text-center font-mono">
              El UID de 13.56 MHz está grabado en el reverso de tu tarjeta.
            </p>
          </form>
        </div>
      </div>

      {/* Feature Information Cards (Sharp Urbiko Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card-urbiko p-6 space-y-3">
          <div className="w-10 h-10 rounded-sm bg-[#1a1a1a] border border-[#333] flex items-center justify-center text-[#44c2cf]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-heading uppercase tracking-wider">
            Autenticidad Criptográfica
          </h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Identificador inmutable de fábrica sin posibilidad de clonación física ni alteración digital.
          </p>
          <div className="pt-2 text-[10px] font-mono text-[#44c2cf] uppercase tracking-wider">
            Chip NFC HF 13.56 MHz Homologado
          </div>
        </div>

        <div className="card-urbiko p-6 space-y-3">
          <div className="w-10 h-10 rounded-sm bg-[#1a1a1a] border border-[#333] flex items-center justify-center text-purple-400">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-heading uppercase tracking-wider">
            Trazabilidad de Pedidos
          </h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Asociación directa con el pedido de compra. Conoce la fecha oficial y el estado de entrega del par.
          </p>
          <div className="pt-2 text-[10px] font-mono text-purple-400 uppercase tracking-wider">
            Cadena de Custodia Vinculada
          </div>
        </div>

        <div className="card-urbiko p-6 space-y-3">
          <div className="w-10 h-10 rounded-sm bg-[#1a1a1a] border border-[#333] flex items-center justify-center text-emerald-400">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-heading uppercase tracking-wider">
            Privacidad & Antifraude
          </h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Certificación pública de características y legitimidad protegiendo de forma absoluta tus datos personales.
          </p>
          <div className="pt-2 text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
            Datos Personales Blindados
          </div>
        </div>
      </div>

      {/* Guide Footer Note */}
      <div className="p-4 rounded-sm bg-[#0a0a0a] border border-[#262626] flex items-start gap-3">
        <HelpCircle className="w-4 h-4 text-[#44c2cf] flex-shrink-0 mt-0.5" />
        <div className="text-xs text-gray-400 leading-relaxed">
          <span className="font-semibold text-white">Instrucciones de escaneo: </span>
          En Android (Chrome), presiona "Escanear Tarjeta NFC" y acerca la tarjeta física a la parte posterior del smartphone. En iPhone o navegador web de escritorio, ingresa el código UID impreso directamente en el recuadro superior.
        </div>
      </div>
    </div>
  );
}
