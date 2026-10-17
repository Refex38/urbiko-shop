"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  Cpu, 
  Tag, 
  Calendar, 
  PackageCheck, 
  ArrowLeft, 
  CheckCircle2, 
  Lock, 
  ExternalLink, 
  Copy, 
  Check, 
  RefreshCw, 
  Sparkles,
  ShoppingBag,
  Clock,
  Layers,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import type { PassportResult } from "@/app/actions/passport";

export default function PassportDetailsClient({ data }: { data: PassportResult }) {
  const [copiedUid, setCopiedUid] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2500);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "Fecha no registrada";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(d);
    } catch {
      return isoString;
    }
  };

  // Case 1: UID not found / Counterfeit alert
  if (!data.found || data.status === 'not_found') {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Escáner</span>
        </Link>

        <div className="rounded-3xl bg-[#140a0a] border border-red-900/50 p-8 sm:p-12 text-center relative overflow-hidden shadow-[0_0_50px_rgba(239,68,68,0.15)]">
          <div className="w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-red-500 animate-pulse" />
          </div>

          <div className="inline-block px-4 py-1 rounded-full bg-red-500/20 text-red-400 font-bold text-xs uppercase tracking-wider mb-4 border border-red-500/30">
            Alerta de Autenticidad Crítica
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white mb-3">
            Tarjeta / UID No Reconocido
          </h1>
          <p className="text-sm sm:text-base text-gray-400 max-w-lg mx-auto mb-6">
            El identificador escaneado no figura en los registros de la bóveda oficial de Urbiko. Esto puede significar que la tarjeta es apócrifa, no homologada o no proviene de nuestro sistema de distribución oficial.
          </p>

          <div className="bg-[#1c1212] border border-red-900/40 rounded-xl p-4 max-w-md mx-auto mb-8 font-mono text-xs text-red-300 break-all">
            <span className="text-gray-500 block mb-1">UID Escaneado:</span>
            <span className="text-red-400 font-bold text-sm">{data.scannedUid}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/passport"
              className="px-6 py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Escanear Otra Tarjeta</span>
            </Link>
            <Link
              href="/about"
              className="px-6 py-3.5 bg-[#222] hover:bg-[#333] text-gray-300 font-bold rounded-xl transition-colors text-sm flex items-center justify-center"
            >
              <span>Conoce Nuestro Sistema Antifraude</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Tag revoked / blacklisted
  if (data.status === 'revoked') {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Escáner</span>
        </Link>

        <div className="rounded-3xl bg-[#140a0a] border border-red-600/50 p-8 sm:p-12 relative overflow-hidden shadow-[0_0_60px_rgba(220,38,38,0.25)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-8 border-b border-red-900/40">
            <div className="w-16 h-16 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center flex-shrink-0">
              <ShieldAlert className="w-8 h-8 text-red-500" />
            </div>
            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-red-600 text-white font-black text-xs uppercase tracking-wider mb-2">
                Tarjeta Revocada en Lista Negra
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Alerta Antifraude: Producto Bloqueado
              </h1>
              <p className="text-sm text-red-300 mt-1">
                {data.message}
              </p>
            </div>
          </div>

          <div className="py-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-[#1c1212] p-4 rounded-xl border border-red-900/40">
                <span className="text-gray-500 block mb-1">Motivo de Revocación:</span>
                <span className="text-white font-bold text-sm">
                  {data.tag?.reason || "Reporte de extravío o sustracción de mercancía"}
                </span>
              </div>
              <div className="bg-[#1c1212] p-4 rounded-xl border border-red-900/40">
                <span className="text-gray-500 block mb-1">Fecha de Bloqueo:</span>
                <span className="text-white font-bold text-sm">
                  {formatDate(data.tag?.deactivatedAt)}
                </span>
              </div>
            </div>

            {data.product && (
              <div className="bg-[#181111] p-5 rounded-2xl border border-red-900/30 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-gray-500 uppercase tracking-wider block font-bold">
                    Modelo Original Asociado:
                  </span>
                  <span className="text-lg font-bold text-white">{data.product.name}</span>
                  <span className="text-xs text-gray-400 block mt-0.5">
                    {data.product.colorName} • Talla US {data.product.sizeUs} • S/N: {data.product.serialNumber}
                  </span>
                </div>
              </div>
            )}

            <div className="p-4 bg-red-950/30 rounded-xl border border-red-900/40 text-xs text-red-300">
              <p className="font-semibold mb-1">Advertencia para compradores:</p>
              <p>
                Este par de calzado y su tarjeta física han sido dados de baja formalmente. No adquiera este producto ya que carece de garantía oficial, soporte y su transferencia comercial no es reconocida por Urbiko.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-red-900/40 flex justify-end">
            <Link
              href="/passport"
              className="px-6 py-3 bg-[#222] hover:bg-[#333] text-white font-bold rounded-xl transition-colors text-sm flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Escanear Otra Tarjeta</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Authentic & Active Passport!
  const product = data.product!;
  const traceability = data.traceability!;
  const images = product.images.length > 0 ? product.images : [{ url: '/images/sneaker-1.webp', isPrimary: true }];
  const currentImage = images[selectedImageIndex] || images[0];

  const isTradeIn = traceability.condition === 'TRADE_IN';

  return (
    <div className="max-w-6xl mx-auto py-8 sm:py-12 px-4 space-y-10">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#44c2cf] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Escanear otra tarjeta</span>
        </Link>

        {product.id && (
          <Link
            href={`/products/${product.id}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#44c2cf] bg-[#44c2cf]/10 hover:bg-[#44c2cf]/20 border border-[#44c2cf]/30 px-3.5 py-1.5 rounded-full transition-colors"
          >
            <span>Ver en Catálogo Urbiko</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Main Certificate Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1a1a] via-[#0d1212] to-[#0a0a0a] border border-[#44c2cf]/40 p-6 sm:p-10 shadow-[0_0_60px_rgba(68,194,207,0.15)]">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#44c2cf]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Pasaporte Digital Verificado • 100% Auténtico</span>
            </div>

            <div>
              <span className="text-xs uppercase tracking-widest text-[#44c2cf] font-mono font-bold block mb-1">
                {product.brand} • {product.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                {product.name}
              </h1>
            </div>

            <p className="text-sm text-gray-300 max-w-2xl leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Condition & Ownership Quick Badges */}
          <div className="flex flex-row md:flex-col gap-3 flex-shrink-0">
            <div className={`p-4 rounded-2xl border text-center ${
              isTradeIn 
                ? 'bg-purple-950/40 border-purple-800/50 text-purple-300' 
                : 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
            }`}>
              <span className="text-[10px] uppercase tracking-wider block text-gray-400 font-bold mb-1">
                Condición del Par
              </span>
              <span className="text-sm font-black flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                {traceability.conditionLabel}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#141414] border border-[#262626] text-center">
              <span className="text-[10px] uppercase tracking-wider block text-gray-400 font-bold mb-1">
                Historial de Propiedad
              </span>
              <span className="text-sm font-bold text-white flex items-center justify-center gap-1.5">
                <PackageCheck className="w-4 h-4 text-[#44c2cf]" />
                {traceability.ownershipSummary}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Product Visuals & Characteristics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Image Gallery (Catalog Photos) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] rounded-3xl bg-[#0f0f0f] border border-[#222] overflow-hidden flex items-center justify-center p-6 group">
            <img
              src={currentImage.url}
              alt={product.name}
              className="max-h-full max-w-full object-contain mix-blend-lighten transition-transform duration-500 group-hover:scale-105"
            />

            {/* Gallery Navigation Arrows */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white border border-[#333] transition-all"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white border border-[#333] transition-all"
                  aria-label="Foto siguiente"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="absolute bottom-3 left-3 px-3 py-1 bg-black/70 backdrop-blur-md rounded-full border border-white/10 text-[11px] text-gray-300 font-mono">
              Foto Oficial de Catálogo ({selectedImageIndex + 1}/{images.length})
            </div>
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 flex-shrink-0 rounded-2xl bg-[#0f0f0f] border p-2 overflow-hidden transition-all ${
                    selectedImageIndex === idx 
                      ? 'border-[#44c2cf] shadow-[0_0_15px_rgba(68,194,207,0.3)]' 
                      : 'border-[#222] opacity-60 hover:opacity-100 hover:border-[#444]'
                  }`}
                >
                  <img src={img.url} alt="Miniatura" className="w-full h-full object-contain mix-blend-lighten" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Technical Specs & Hardware Metadata */}
        <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
          <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-[#222] space-y-6">
            <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-[#222] pb-4">
              <Cpu className="w-4 h-4 text-[#44c2cf]" />
              <span>Especificaciones de la Unidad Física</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#141414] p-3.5 rounded-xl border border-[#262626]">
                <span className="text-[11px] text-gray-500 uppercase tracking-wider block font-semibold mb-1">
                  Talla Calzado
                </span>
                <span className="text-base font-bold text-white">
                  US {product.sizeUs}
                </span>
              </div>

              <div className="bg-[#141414] p-3.5 rounded-xl border border-[#262626]">
                <span className="text-[11px] text-gray-500 uppercase tracking-wider block font-semibold mb-1">
                  Colorway Oficial
                </span>
                <span className="text-base font-bold text-white truncate block">
                  {product.colorName}
                </span>
              </div>

              <div className="bg-[#141414] p-3.5 rounded-xl border border-[#262626]">
                <span className="text-[11px] text-gray-500 uppercase tracking-wider block font-semibold mb-1">
                  Número de Serie Físico
                </span>
                <span className="text-xs font-mono font-bold text-[#44c2cf] truncate block">
                  {product.serialNumber}
                </span>
              </div>

              <div className="bg-[#141414] p-3.5 rounded-xl border border-[#262626]">
                <span className="text-[11px] text-gray-500 uppercase tracking-wider block font-semibold mb-1">
                  Fecha de Compra
                </span>
                <span className="text-xs font-bold text-white truncate block">
                  {formatDate(traceability.purchaseDate)}
                </span>
              </div>
            </div>

            {/* Hardware NFC UID */}
            <div className="bg-[#141414] p-4 rounded-2xl border border-[#262626] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400 font-semibold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#44c2cf]" />
                  UID de Hardware (NFC HF):
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(data.tag?.epc || '')}
                  className="text-[11px] text-[#44c2cf] hover:underline flex items-center gap-1"
                >
                  {copiedUid ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar UID</span>
                    </>
                  )}
                </button>
              </div>
              <div className="font-mono text-xs text-white bg-[#0a0a0a] p-2.5 rounded-lg border border-[#333] break-all select-all">
                {data.tag?.epc}
              </div>
              <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                <span>Protocolo: {data.tag?.protocol || 'NFC_HF 13.56 MHz'}</span>
                <span>Chip Inmutable ROM</span>
              </div>
            </div>
          </div>

          {/* Privacy & Anti-Fraud Guarantee Card */}
          <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-800/30 text-xs text-emerald-300 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Protección Antifraude & Privacidad Blindada</span>
            </div>
            <p className="text-emerald-300/80 leading-relaxed">
              Este pasaporte certifica la legitimidad física del calzado y su cadena de custodia sin divulgar nombres, direcciones ni datos de pago, garantizando absoluta privacidad conforme a las normativas de seguridad digital.
            </p>
          </div>
        </div>
      </div>

      {/* Traceability Timeline: History of Orders & Custody */}
      <div className="rounded-3xl bg-[#0f0f0f] border border-[#222] p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222] pb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-[#44c2cf]" />
              <span>Trazabilidad Criptográfica de Pedidos</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              Registro inmutable de la vida de este par, conectando su tarjeta física con los pedidos oficiales de compra y venta.
            </p>
          </div>

          <div className="px-4 py-2 rounded-xl bg-[#161616] border border-[#2e2e2e] text-xs font-mono text-gray-300 flex items-center gap-2 self-start sm:self-auto">
            <Clock className="w-4 h-4 text-[#44c2cf]" />
            <span>{traceability.history.length} Eventos Verificados</span>
          </div>
        </div>

        {/* Timeline Events List */}
        <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-2 sm:before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-[#44c2cf] before:via-purple-500 before:to-emerald-500">
          {traceability.history.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="relative group"
            >
              {/* Dot */}
              <div className="absolute -left-[30px] sm:-left-[38px] top-1.5 w-4 h-4 rounded-full bg-[#0a0a0a] border-2 border-[#44c2cf] group-hover:scale-125 transition-transform flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#44c2cf]" />
              </div>

              {/* Event Card */}
              <div className="p-5 rounded-2xl bg-[#141414] border border-[#262626] group-hover:border-[#383838] transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{event.title}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#44c2cf]/10 text-[#44c2cf] border border-[#44c2cf]/20">
                      {event.badge}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    {formatDate(event.date)}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                  {event.subtitle}
                </p>

                {event.orderFolio && (
                  <div className="pt-2 flex items-center gap-2 text-xs font-mono text-gray-400">
                    <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />
                    <span>Folio Oficial de Transacción:</span>
                    <span className="text-white font-bold">{event.orderFolio}</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
