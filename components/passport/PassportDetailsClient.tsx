"use client";

import { useState } from "react";
import Link from "next/link";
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
    setTimeout(() => setCopiedUid(false), 2000);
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
      <div className="max-w-3xl mx-auto py-12 px-4 space-y-6">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Escáner</span>
        </Link>

        <div className="card-urbiko border-red-900/60 p-8 sm:p-12 text-center bg-[#120a0a]">
          <div className="w-16 h-16 rounded-sm bg-red-950/60 border border-red-800/60 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500 animate-pulse" />
          </div>

          <div className="inline-block px-3 py-1 rounded-sm bg-red-950 border border-red-800/80 text-red-400 font-mono text-xs uppercase tracking-wider mb-4">
            Alerta Crítica Antifraude
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wide text-white mb-3">
            Tarjeta / UID No Reconocido
          </h1>
          <p className="text-sm text-gray-400 max-w-lg mx-auto mb-6 leading-relaxed">
            El identificador escaneado no existe en los registros oficiales de Urbiko. La tarjeta física puede ser apócrifa o no haber sido homologada mediante nuestro protocolo criptográfico.
          </p>

          <div className="bg-[#0a0a0a] border border-red-900/40 rounded-sm p-4 max-w-md mx-auto mb-8 font-mono text-xs text-red-300 break-all">
            <span className="text-gray-500 block mb-1 uppercase text-[10px]">UID Consultado:</span>
            <span className="text-red-400 font-bold text-sm tracking-widest">{data.scannedUid}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/passport"
              className="btn-primary flex items-center justify-center gap-2 text-xs font-heading uppercase tracking-wider"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Escanear Otra Tarjeta</span>
            </Link>
            <Link
              href="/about"
              className="btn-secondary flex items-center justify-center gap-2 text-xs font-heading uppercase tracking-wider"
            >
              <span>Protocolo Antifraude</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Tag revoked / blacklisted
  if (data.status === 'revoked') {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 space-y-6">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Escáner</span>
        </Link>

        <div className="card-urbiko border-red-600/60 p-8 sm:p-10 bg-[#120a0a] space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-red-900/40">
            <div className="w-14 h-14 rounded-sm bg-red-950 border border-red-800 flex items-center justify-center flex-shrink-0">
              <ShieldAlert className="w-7 h-7 text-red-500" />
            </div>
            <div>
              <div className="inline-block px-2.5 py-0.5 rounded-sm bg-red-600 text-black font-mono font-bold text-[10px] uppercase tracking-wider mb-2">
                UID Bloqueado en Lista Negra
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wide text-white">
                Producto Revocado por Reporte
              </h1>
              <p className="text-xs sm:text-sm text-red-300 mt-1">
                {data.message}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="bg-[#0a0a0a] p-4 rounded-sm border border-red-900/40">
              <span className="text-gray-500 block mb-1 uppercase text-[10px]">Causa de Revocación:</span>
              <span className="text-white font-bold text-sm">
                {data.tag?.reason || "Reporte de extravío o robo de mercancía"}
              </span>
            </div>
            <div className="bg-[#0a0a0a] p-4 rounded-sm border border-red-900/40">
              <span className="text-gray-500 block mb-1 uppercase text-[10px]">Fecha de Bloqueo:</span>
              <span className="text-white font-bold text-sm">
                {formatDate(data.tag?.deactivatedAt)}
              </span>
            </div>
          </div>

          {data.product && (
            <div className="bg-[#0a0a0a] p-4 rounded-sm border border-[#262626] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-mono">
                  Calzado Asociado:
                </span>
                <span className="text-base font-bold text-white font-heading">{data.product.name}</span>
                <span className="text-xs text-gray-400 block mt-0.5 font-mono">
                  {data.product.colorName} • Talla US {data.product.sizeUs} • S/N: {data.product.serialNumber}
                </span>
              </div>
            </div>
          )}

          <div className="p-4 bg-red-950/20 rounded-sm border border-red-900/40 text-xs text-red-300">
            <p className="font-semibold mb-1">Aviso de seguridad para compradores:</p>
            <p className="text-red-300/80">
              Este chip NFC y su mercancía física fueron dados de baja formalmente. Urbiko no reconoce este producto para garantías, devoluciones ni operaciones de Trade-In.
            </p>
          </div>

          <div className="pt-4 border-t border-red-900/40 flex justify-end">
            <Link
              href="/passport"
              className="btn-secondary text-xs font-heading uppercase tracking-wider flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Escanear Otra Tarjeta</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 3: Authentic & Active Passport
  const product = data.product!;
  const traceability = data.traceability!;
  const images = product.images.length > 0 ? product.images : [{ url: '/images/sneaker-1.webp', isPrimary: true }];
  const currentImage = images[selectedImageIndex] || images[0];
  const isTradeIn = traceability.condition === 'TRADE_IN';

  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-12 px-4 sm:px-6 lg:px-8 space-y-10">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262626] pb-4">
        <Link 
          href="/passport" 
          className="inline-flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-gray-400 hover:text-[#44c2cf] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Escanear otra tarjeta</span>
        </Link>

        {product.id && (
          <Link
            href={`/products/${product.id}`}
            className="inline-flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-[#44c2cf] border border-[#44c2cf]/40 hover:bg-[#44c2cf]/10 px-4 py-2 rounded-sm transition-colors"
          >
            <span>Ver en Catálogo Urbiko</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Main Certificate Header Banner (Sharp Urbiko Card) */}
      <div className="card-urbiko p-6 sm:p-10 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#161616] border border-emerald-500/40 rounded-sm text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Pasaporte Criptográfico Oficial • Activo & Homologado</span>
            </div>

            <div>
              <span className="text-xs uppercase tracking-widest text-[#44c2cf] font-mono font-bold block mb-1">
                {product.brand} • {product.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-heading uppercase tracking-tight">
                {product.name}
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-gray-300 max-w-2xl leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Condition & Ownership Badges */}
          <div className="flex flex-row lg:flex-col gap-3 flex-shrink-0">
            <div className={`p-4 rounded-sm border text-center min-w-[200px] ${
              isTradeIn 
                ? 'bg-purple-950/20 border-purple-800/40 text-purple-300' 
                : 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
            }`}>
              <span className="text-[10px] uppercase font-mono tracking-wider block text-gray-400 mb-1">
                Condición del Calzado
              </span>
              <span className="text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {traceability.conditionLabel}
              </span>
            </div>

            <div className="p-4 rounded-sm bg-[#161616] border border-[#262626] text-center min-w-[200px]">
              <span className="text-[10px] uppercase font-mono tracking-wider block text-gray-400 mb-1">
                Historial de Propiedad
              </span>
              <span className="text-xs font-mono font-bold text-white uppercase flex items-center justify-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-[#44c2cf]" />
                {traceability.ownershipSummary}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Catalog Photos & Technical Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] rounded-sm bg-[#0a0a0a] border border-[#262626] overflow-hidden flex items-center justify-center p-6 group">
            <img
              src={currentImage.url}
              alt={product.name}
              className="max-h-full max-w-full object-contain mix-blend-lighten transition-transform duration-300 group-hover:scale-105"
            />

            {/* Gallery Navigation Arrows */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-sm bg-black/80 hover:bg-black text-white border border-[#333] transition-all"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-sm bg-black/80 hover:bg-black text-white border border-[#333] transition-all"
                  aria-label="Foto siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            <div className="absolute bottom-2 left-2 px-2.5 py-1 bg-black/80 border border-[#333] rounded-sm text-[10px] text-gray-300 font-mono uppercase tracking-wider">
              Foto Oficial ({selectedImageIndex + 1}/{images.length})
            </div>
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 flex-shrink-0 rounded-sm bg-[#0a0a0a] border p-2 overflow-hidden transition-all ${
                    selectedImageIndex === idx 
                      ? 'border-[#44c2cf] shadow-[0_0_10px_#44c2cf33]' 
                      : 'border-[#262626] opacity-60 hover:opacity-100 hover:border-[#444]'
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
          <div className="card-urbiko p-6 space-y-6">
            <h3 className="text-sm font-bold text-white font-heading uppercase tracking-wider flex items-center gap-2 border-b border-[#262626] pb-3">
              <Cpu className="w-4 h-4 text-[#44c2cf]" />
              <span>Especificaciones de la Unidad Física</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="bg-[#0a0a0a] p-3 rounded-sm border border-[#262626]">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">
                  Talla Calzado
                </span>
                <span className="text-sm font-bold text-white">
                  US {product.sizeUs}
                </span>
              </div>

              <div className="bg-[#0a0a0a] p-3 rounded-sm border border-[#262626]">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">
                  Colorway
                </span>
                <span className="text-sm font-bold text-white truncate block">
                  {product.colorName}
                </span>
              </div>

              <div className="bg-[#0a0a0a] p-3 rounded-sm border border-[#262626]">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">
                  Número de Serie
                </span>
                <span className="text-xs font-bold text-[#44c2cf] truncate block">
                  {product.serialNumber}
                </span>
              </div>

              <div className="bg-[#0a0a0a] p-3 rounded-sm border border-[#262626]">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">
                  Fecha de Compra
                </span>
                <span className="text-xs font-bold text-white truncate block">
                  {formatDate(traceability.purchaseDate)}
                </span>
              </div>
            </div>

            {/* Hardware NFC UID */}
            <div className="bg-[#0a0a0a] p-4 rounded-sm border border-[#262626] space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-gray-400 font-semibold flex items-center gap-1.5 uppercase text-[11px]">
                  <Lock className="w-3.5 h-3.5 text-[#44c2cf]" />
                  UID de Hardware:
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
              <div className="font-mono text-xs text-white bg-[#141414] p-2.5 rounded-sm border border-[#333] break-all select-all tracking-wider">
                {data.tag?.epc}
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-gray-500 pt-1">
                <span>Protocolo: {data.tag?.protocol || 'NFC_HF 13.56 MHz'}</span>
                <span>ROM Inmutable</span>
              </div>
            </div>
          </div>

          {/* Privacy & Antifraud Assurance */}
          <div className="p-4 rounded-sm bg-[#121212] border border-[#262626] text-xs text-gray-300 space-y-2 font-mono">
            <div className="flex items-center gap-2 font-bold text-emerald-400 uppercase text-[11px]">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Privacidad & Antifraude Garantizados</span>
            </div>
            <p className="text-gray-400 text-[11px] leading-relaxed">
              El pasaporte digital valida la autenticidad del producto físico y su trazabilidad de pedidos sin exponer nombres, direcciones ni datos de pago del comprador.
            </p>
          </div>
        </div>
      </div>

      {/* Traceability Timeline: History of Orders & Custody */}
      <div className="card-urbiko p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#262626] pb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white font-heading uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#44c2cf]" />
              <span>Trazabilidad Criptográfica de Pedidos</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Historial oficial de adquisición conectando la tarjeta física con los pedidos de compra en el sistema.
            </p>
          </div>

          <div className="px-3 py-1.5 rounded-sm bg-[#0a0a0a] border border-[#262626] text-xs font-mono text-gray-300 flex items-center gap-2 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-[#44c2cf]" />
            <span>{traceability.history.length} Registros Verificados</span>
          </div>
        </div>

        {/* Timeline Events List */}
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#262626]">
          {traceability.history.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="relative"
            >
              {/* Timeline marker */}
              <div className="absolute -left-[28px] sm:-left-[36px] top-1.5 w-3.5 h-3.5 rounded-sm bg-[#050505] border-2 border-[#44c2cf] flex items-center justify-center">
                <div className="w-1 h-1 bg-[#44c2cf]" />
              </div>

              {/* Event Card */}
              <div className="p-4 sm:p-5 rounded-sm bg-[#0a0a0a] border border-[#262626] hover:border-[#44c2cf]/40 transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs sm:text-sm font-bold text-white font-heading uppercase tracking-wide">
                      {event.title}
                    </span>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-[#161616] text-[#44c2cf] border border-[#44c2cf]/30">
                      {event.badge}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    {formatDate(event.date)}
                  </span>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed">
                  {event.subtitle}
                </p>

                {event.orderFolio && (
                  <div className="pt-2 flex items-center gap-2 text-xs font-mono text-gray-400">
                    <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />
                    <span>Folio de Transacción:</span>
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
