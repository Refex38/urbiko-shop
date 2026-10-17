"use client";

import { useState } from "react";
import { 
  Search, 
  MoreVertical, 
  ShieldAlert, 
  RefreshCcw, 
  ShieldCheck, 
  Calendar, 
  UserCheck, 
  AlertTriangle, 
  X, 
  Cpu, 
  ChevronDown, 
  Hash,
  Clock,
  Package
} from "lucide-react";
import RfidScanner from "./RfidScanner";
import { revokeRfidTag } from "@/app/actions/rfid";

export interface ActiveTag {
  id: string;
  epc: string;
  status: string;
  assignedAt?: string | null;
  deactivatedAt?: string | null;
  adminName?: string | null;
  reason?: string | null;
  orderInfo?: {
    orderNumber?: string | null;
    status?: string | null;
    purchaseDate?: string | null;
  } | null;
  unit?: {
    id?: string | null;
    serialNumber?: string | null;
    variant?: {
      sizeUs?: string | null;
      colorName?: string | null;
      product?: {
        name?: string | null;
      } | null;
    } | null;
  } | null;
}

export default function ActiveTagsList({ activeTags }: { activeTags: ActiveTag[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  
  // Revocation Modal state
  const [revokingTag, setRevokingTag] = useState<ActiveTag | null>(null);
  const [revocationReason, setRevocationReason] = useState("Robo de mercancía física");
  const [revokingLoading, setRevokingLoading] = useState(false);

  // Replacement Modal state
  const [replacingTag, setReplacingTag] = useState<ActiveTag | null>(null);

  const filteredTags = activeTags.filter((tag) => {
    const search = searchTerm.toLowerCase();
    const productName = tag.unit?.variant?.product?.name?.toLowerCase() || "";
    const color = tag.unit?.variant?.colorName?.toLowerCase() || "";
    const epc = tag.epc?.toLowerCase() || "";
    const serial = tag.unit?.serialNumber?.toLowerCase() || "";
    const admin = tag.adminName?.toLowerCase() || "";
    return productName.includes(search) || color.includes(search) || epc.includes(search) || serial.includes(search) || admin.includes(search);
  });

  const formatDate = (dateVal?: any) => {
    if (!dateVal) return "Fecha no registrada";
    let str = typeof dateVal === 'object' && dateVal !== null && 'epochMilliseconds' in dateVal
      ? new Date(Number(dateVal.epochMilliseconds)).toISOString()
      : typeof dateVal?.toISOString === 'function'
      ? dateVal.toISOString()
      : typeof dateVal?.toString === 'function' && dateVal.toString() !== '[object Object]'
      ? dateVal.toString()
      : String(dateVal);
    const date = new Date(str);
    if (isNaN(date.getTime())) return "Fecha no registrada";
    return date.toLocaleDateString("es-MX", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  };

  const handleConfirmRevoke = async () => {
    if (!revokingTag) return;
    setRevokingLoading(true);
    try {
      const res = await revokeRfidTag(revokingTag.id, revocationReason);
      if (res.success) {
        setRevokingTag(null);
      } else {
        alert(`Error al revocar: ${res.error}`);
      }
    } catch (err: any) {
      alert(`Error inesperado: ${err.message}`);
    } finally {
      setRevokingLoading(false);
    }
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden">
      {/* Header bar with title and search */}
      <div className="bg-[#0c0c0c] px-4 sm:px-6 py-3.5 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-xs sm:text-sm font-heading font-extrabold text-white uppercase tracking-wider whitespace-nowrap">
            Etiquetas Activas en Inventario ({activeTags.length})
          </h2>
        </div>
        
        {/* Search input with updated nomenclature */}
        <div className="relative w-full sm:max-w-sm">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-9 pr-3 py-2 border border-[#262626] rounded-sm leading-5 bg-[#050505] text-white placeholder-gray-500 text-xs font-mono focus:outline-none focus:border-[#44c2cf] transition-colors"
            placeholder="Buscar por modelo, color o UID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {/* Active Tags Cards List */}
      <div className="p-0 overflow-y-auto max-h-[65vh] divide-y divide-[#1f1f1f]">
        {filteredTags.map((tag) => (
          <div 
            key={tag.id} 
            className="p-4 sm:p-5 hover:bg-[#141414] transition-colors relative"
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              {/* Product Info & UID & Traceability */}
              <div className="space-y-2.5 flex-1 min-w-0">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="text-white font-heading font-bold text-sm sm:text-base uppercase tracking-wide">
                      {tag.unit?.variant?.product?.name || "Sneaker Urbiko"}
                    </h3>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-sm flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Pasaporte Activo
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-gray-400">
                    <span>Talla: <strong className="text-white">{tag.unit?.variant?.sizeUs || "N/A"} US</strong></span>
                    <span>•</span>
                    <span>Color: <strong className="text-white">{tag.unit?.variant?.colorName || "N/A"}</strong></span>
                    {tag.unit?.serialNumber && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-gray-400">S/N: {tag.unit.serialNumber}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Hardware UID (Updated Nomenclature) */}
                <div className="bg-[#050505] border border-[#262626] rounded-sm px-3 py-1.5 inline-flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 max-w-full">
                  <span className="text-[10px] uppercase font-mono font-bold text-gray-400 tracking-wider flex items-center gap-1 whitespace-nowrap">
                    <Cpu className="w-3 h-3 text-[#44c2cf]" /> UID de Hardware:
                  </span>
                  <span className="font-mono text-xs text-[#44c2cf] font-bold tracking-wider break-all select-all">
                    {tag.epc}
                  </span>
                </div>

                {/* Traceability & Internal Audit Logs */}
                <div className="pt-2 border-t border-[#1f1f1f] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-gray-400">
                  <div className="flex items-center gap-1.5 text-gray-300">
                    <Clock className="w-3 h-3 text-[#44c2cf]" />
                    <span className="text-gray-500">Vinculado:</span>
                    <span>{formatDate(tag.assignedAt)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-gray-300">
                    <UserCheck className="w-3 h-3 text-emerald-400" />
                    <span className="text-gray-500">Autorizó:</span>
                    <span className="text-white">{tag.adminName || "Admin"}</span>
                  </div>

                  {tag.orderInfo ? (
                    <div className="flex items-center gap-1.5 text-gray-300">
                      <Package className="w-3 h-3 text-purple-400" />
                      <span className="text-gray-500">Pedido:</span>
                      <span className="font-bold text-white">#{tag.orderInfo.orderNumber}</span>
                      <span className={`px-1.5 py-0.2 rounded-sm text-[10px] font-mono uppercase border ${
                        tag.orderInfo.status === 'delivered' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      }`}>
                        {tag.orderInfo.status === 'delivered' ? 'Entregado' : 'Listo p/ entrega'}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span className="text-[10px] text-gray-400 uppercase tracking-wider">En Almacén</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Dropdown Menu */}
              <div className="relative flex-shrink-0 self-start md:self-center">
                <button
                  type="button"
                  onClick={() => setOpenDropdownId(openDropdownId === tag.id ? null : tag.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-mono uppercase tracking-wider bg-[#141414] hover:bg-[#1f1f1f] text-gray-300 border border-[#262626] transition-colors focus:outline-none"
                >
                  <span>Acciones</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${openDropdownId === tag.id ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Floating Panel */}
                {openDropdownId === tag.id && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setOpenDropdownId(null)} 
                    />
                    <div className="absolute right-0 mt-1 w-60 card-urbiko rounded-sm shadow-2xl z-50 p-1 animate-in fade-in zoom-in-95 duration-150">
                      {/* High Priority: Revoke / Blacklist */}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenDropdownId(null);
                          setRevokingTag(tag);
                        }}
                        className="w-full flex items-start gap-2 p-2 rounded-sm text-left text-red-400 hover:text-white hover:bg-red-950/60 transition-colors"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-mono font-bold uppercase tracking-wider leading-tight">Revocar Tag</p>
                          <p className="text-[10px] font-mono text-gray-400 leading-normal mt-0.5">
                            Bloquear en lista negra por robo o extravío.
                          </p>
                        </div>
                      </button>

                      <div className="my-1 border-t border-[#1f1f1f]" />

                      {/* Replace Tag */}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenDropdownId(null);
                          setReplacingTag(tag);
                        }}
                        className="w-full flex items-start gap-2 p-2 rounded-sm text-left text-amber-400 hover:text-white hover:bg-amber-950/40 transition-colors"
                      >
                        <RefreshCcw className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-mono font-bold uppercase tracking-wider leading-tight">Reemplazar Tag</p>
                          <p className="text-[10px] font-mono text-gray-400 leading-normal mt-0.5">
                            Asignar un nuevo UID si el chip está dañado.
                          </p>
                        </div>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredTags.length === 0 && (
          <div className="p-8 text-center text-gray-500 space-y-1 font-mono text-xs">
            <Cpu className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <p>
              {activeTags.length === 0 ? "No hay etiquetas RFID / NFC activas en inventario." : "No se encontraron coincidencias para la búsqueda."}
            </p>
          </div>
        )}
      </div>

      {/* MODAL 1: Revocation Confirmation (Blacklist) */}
      {revokingTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="card-urbiko border-2 border-red-500/80 rounded-sm max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setRevokingTag(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-sm hover:bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4 border-b border-[#262626] pb-3">
              <div className="p-2.5 bg-red-600/20 text-red-500 rounded-sm">
                <ShieldAlert className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase font-bold text-red-400 tracking-wider">
                  Acción Antifraude de Alta Prioridad
                </span>
                <h3 className="text-base sm:text-lg font-heading font-extrabold uppercase tracking-wide text-white">
                  Revocar UID de Hardware
                </h3>
              </div>
            </div>

            <div className="space-y-4 mb-6 text-xs font-mono text-gray-300">
              <div className="bg-[#050505] border border-[#262626] rounded-sm p-3 space-y-1">
                <p className="text-white font-heading font-bold text-sm uppercase">
                  {revokingTag.unit?.variant?.product?.name}
                </p>
                <p className="text-gray-400">
                  Talla: {revokingTag.unit?.variant?.sizeUs} US • Color: {revokingTag.unit?.variant?.colorName}
                </p>
                <p className="font-mono text-[#44c2cf] break-all pt-1 text-[11px]">
                  UID: {revokingTag.epc}
                </p>
              </div>

              <div className="p-3 bg-red-950/40 border-l-2 border-red-500 rounded-sm text-red-200">
                <p className="font-bold flex items-center gap-1.5 mb-1 text-red-300 uppercase">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                  Consecuencias de la revocación:
                </p>
                <p className="text-[11px] leading-relaxed text-red-200/90">
                  El pasaporte digital quedará <strong>bloqueado permanentemente en lista negra</strong>. Cualquier intento de validación, devolución o Trade-In disparará alerta roja.
                </p>
              </div>

              <div>
                <label className="block text-gray-400 font-bold mb-1.5 text-[10px] uppercase tracking-wider">
                  Motivo de Revocación / Baja:
                </label>
                <select
                  value={revocationReason}
                  onChange={(e) => setRevocationReason(e.target.value)}
                  className="w-full bg-[#050505] border border-[#262626] rounded-sm p-2.5 text-white text-xs font-mono focus:border-red-500 focus:outline-none"
                >
                  <option value="Robo de mercancía física">Robo de mercancía física (Sustracción en tienda/almacén)</option>
                  <option value="Extravío en almacén o tránsito">Extravío en almacén o durante paquetería</option>
                  <option value="Chip NFC dañado o adulterado">Chip NFC dañado, ilegible o adulterado</option>
                  <option value="Devolución fraudulenta / Reclamo">Devolución fraudulenta o intento de estafa detectado</option>
                  <option value="Baja administrativa de inventario">Baja administrativa general</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setRevokingTag(null)}
                disabled={revokingLoading}
                className="btn-secondary flex-1 py-2.5 px-4 rounded-sm text-xs font-mono uppercase tracking-wider"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleConfirmRevoke}
                disabled={revokingLoading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm text-xs font-mono font-bold uppercase tracking-wider text-white bg-red-600 hover:bg-red-500 transition-colors shadow-lg shadow-red-600/30 disabled:opacity-50"
              >
                {revokingLoading ? (
                  <>
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Revocando...</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Confirmar Revocación</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Replacement Modal */}
      {replacingTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="card-urbiko rounded-sm max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setReplacingTag(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-sm hover:bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4 border-b border-[#262626] pb-3">
              <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-sm">
                <RefreshCcw className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase font-bold text-amber-400 tracking-wider">
                  Reasignación de Hardware
                </span>
                <h3 className="text-base sm:text-lg font-heading font-extrabold uppercase tracking-wide text-white">
                  Reemplazar Tag RFID / NFC
                </h3>
              </div>
            </div>

            <div className="bg-[#050505] border border-[#262626] rounded-sm p-3 mb-4 text-xs font-mono">
              <p className="text-white font-heading font-bold uppercase">
                {replacingTag.unit?.variant?.product?.name}
              </p>
              <p className="text-gray-400 text-[11px] mt-0.5">
                Talla: {replacingTag.unit?.variant?.sizeUs} US • Color: {replacingTag.unit?.variant?.colorName}
              </p>
              <p className="font-mono text-gray-500 break-all pt-1 text-[11px]">
                UID a dar de baja: {replacingTag.epc}
              </p>
            </div>

            <RfidScanner 
              mode="replace" 
              oldTagId={replacingTag.id} 
              onSuccess={() => setReplacingTag(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
