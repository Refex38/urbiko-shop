"use client";

import { useState, useMemo } from "react";
import { assignNewRfidTag, replaceRfidTag, checkRfidTagAvailability } from "@/app/actions/rfid";
import { 
  SmartphoneNfc, 
  RefreshCcw, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  ShieldCheck, 
  ShieldAlert,
  AlertTriangle,
  Cpu, 
  ArrowRight,
  ShoppingBag,
  Layers,
  Search,
  Tag,
  Package,
  Ban
} from "lucide-react";
import TablePagination from "./TablePagination";

interface Variant {
  id: string;
  colorName: string;
  sizeUs: string;
  imageUrl?: string;
  product: {
    name: string;
  };
}

interface PendingOrderItem {
  orderItemId: string;
  orderId: string;
  orderFolio: string;
  orderStatus: string;
  customerEmail: string;
  variantId: string;
  productName: string;
  sizeUs: string;
  colorName: string;
  quantity: number;
  assignedCount: number;
  missingCount: number;
  imageUrl: string;
  assignedUnits: Array<{
    id: string;
    serialNumber: string;
    tagEpc: string;
  }>;
}

export default function RfidScanner({
  variants = [],
  pendingOrderItems = [],
  mode,
  oldTagId = "",
  onSuccess
}: {
  variants?: Variant[];
  pendingOrderItems?: PendingOrderItem[];
  mode: 'assign' | 'replace';
  oldTagId?: string;
  onSuccess?: () => void;
}) {
  const [searchSource, setSearchSource] = useState<'pending' | 'catalog'>(
    pendingOrderItems.length > 0 ? 'pending' : 'catalog'
  );
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [detectedUid, setDetectedUid] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [checkingTag, setCheckingTag] = useState<boolean>(false);
  const [tagValidation, setTagValidation] = useState<{
    available: boolean;
    reason?: 'ALREADY_ACTIVE' | 'DECOMMISSIONED' | 'OTHER';
    error?: string;
    boundItem?: {
      productName: string;
      serialNumber: string;
      sizeUs: string | null;
      colorName?: string;
    };
  } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({
    type: 'idle',
    message: "Esperando aproximación de tag NFC..."
  });

  // Pagination states for both sections to avoid loading and rendering too many DOM nodes
  const [pendingPage, setPendingPage] = useState<number>(1);
  const [pendingPageSize, setPendingPageSize] = useState<number>(5);

  const [catalogPage, setCatalogPage] = useState<number>(1);
  const [catalogPageSize, setCatalogPageSize] = useState<number>(5);

  const filteredPendingItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return pendingOrderItems;
    return pendingOrderItems.filter(item => (
      item.orderFolio.toLowerCase().includes(q) ||
      item.customerEmail.toLowerCase().includes(q) ||
      item.productName.toLowerCase().includes(q) ||
      item.sizeUs.toLowerCase().includes(q) ||
      item.colorName.toLowerCase().includes(q)
    ));
  }, [pendingOrderItems, searchTerm]);

  const paginatedPendingItems = useMemo(() => {
    const start = (pendingPage - 1) * pendingPageSize;
    return filteredPendingItems.slice(start, start + pendingPageSize);
  }, [filteredPendingItems, pendingPage, pendingPageSize]);

  const filteredVariants = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return variants;
    return variants.filter(v => (
      v.product.name.toLowerCase().includes(q) ||
      v.colorName.toLowerCase().includes(q) ||
      v.sizeUs.toLowerCase().includes(q)
    ));
  }, [variants, searchTerm]);

  const paginatedVariants = useMemo(() => {
    const start = (catalogPage - 1) * catalogPageSize;
    return filteredVariants.slice(start, start + catalogPageSize);
  }, [filteredVariants, catalogPage, catalogPageSize]);

  const selectedOrderItemObj = pendingOrderItems.find(it => it.orderItemId === selectedOrderItemId);
  const selectedVariantObj = variants.find(v => v.id === selectedVariant) || 
    (selectedOrderItemObj ? {
      id: selectedOrderItemObj.variantId,
      colorName: selectedOrderItemObj.colorName,
      sizeUs: selectedOrderItemObj.sizeUs,
      imageUrl: selectedOrderItemObj.imageUrl,
      product: { name: selectedOrderItemObj.productName }
    } : null);

  // Normalization: clean up raw NFC serial number or barcode reader input
  const normalizeUid = (raw: string) => {
    let clean = raw.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
    if (clean.length < 24) {
      clean = clean.padEnd(24, '0');
    }
    return clean;
  };

  const handleTagDetected = async (rawCode: string) => {
    if (mode === 'assign' && !selectedVariant) {
      alert("Por favor selecciona primero el modelo y talla de sneaker a vincular.");
      return;
    }

    const cleanEpc = normalizeUid(rawCode);
    setDetectedUid(cleanEpc);
    setCheckingTag(true);
    setTagValidation(null);
    setFeedback({
      type: 'idle',
      message: "Verificando disponibilidad de la tarjeta en el sistema..."
    });

    try {
      const res = await checkRfidTagAvailability(cleanEpc);
      if (!res.available) {
        setTagValidation({
          available: false,
          reason: res.reason,
          error: res.error,
          boundItem: res.boundItem ? {
            productName: res.boundItem.productName,
            serialNumber: String(res.boundItem.serialNumber || ''),
            sizeUs: res.boundItem.sizeUs,
            colorName: res.boundItem.colorName
          } : undefined
        });
        setFeedback({
          type: 'error',
          message: res.error || "La tarjeta no puede ser utilizada."
        });
      } else {
        setTagValidation({
          available: true
        });
        setFeedback({
          type: 'idle',
          message: "UID válido y disponible. Confirma la vinculación para emitir el pasaporte digital."
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: `Error al validar tarjeta: ${err.message}`
      });
    } finally {
      setCheckingTag(false);
    }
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
    if (tagValidation && !tagValidation.available) return;

    setLoading(true);
    let res;
    if (mode === 'assign') {
      res = await assignNewRfidTag(selectedVariant, detectedUid, selectedOrderItemId || undefined);
    } else {
      res = await replaceRfidTag(oldTagId, detectedUid);
    }

    setLoading(false);

    if (res.success) {
      const successMsg = mode === 'assign'
        ? (selectedOrderItemObj
            ? `Vinculación confirmada. Tarjeta asignada al Pedido Folio #${selectedOrderItemObj.orderFolio} (${selectedOrderItemObj.productName} - Talla ${selectedOrderItemObj.sizeUs} US).`
            : "Vinculación confirmada con éxito. Pasaporte digital emitido y registrado en inventario de bodega.")
        : "Tag reemplazado correctamente. La etiqueta anterior quedó invalidada.";

      setFeedback({
        type: 'success',
        message: successMsg
      });
      setDetectedUid(null);
      setTagValidation(null);
      if (mode === 'assign') {
        setSelectedVariant("");
        setSelectedOrderItemId(null);
      }
      if (onSuccess) onSuccess();
      setTimeout(() => {
        setFeedback({
          type: 'idle',
          message: "Esperando aproximación de tag NFC..."
        });
      }, 5000);
    } else {
      setFeedback({
        type: 'error',
        message: res.error || "Error al registrar la tarjeta."
      });
    }
  };

  const handleDiscard = () => {
    setDetectedUid(null);
    setTagValidation(null);
    setCheckingTag(false);
    setFeedback({
      type: 'idle',
      message: "Lectura descartada. Esperando nuevo tag NFC..."
    });
  };

  const handleSelectPendingItem = (item: PendingOrderItem) => {
    setSelectedOrderItemId(item.orderItemId);
    setSelectedVariant(item.variantId);
    setDetectedUid(null);
  };

  const handleSelectVariant = (variantId: string) => {
    setSelectedOrderItemId(null);
    setSelectedVariant(variantId);
    setDetectedUid(null);
  };

  return (
    <div className="card-urbiko p-3.5 sm:p-6 rounded-sm relative overflow-hidden w-full max-w-full min-w-0">
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#44c2cf] to-transparent opacity-60" />

      {/* Model Selection (Assign Mode) */}
      {mode === 'assign' && (
        <div className="mb-5 space-y-3 w-full max-w-full min-w-0">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400 truncate">
              1. Seleccionar Sneaker a Vincular
            </label>
            {selectedVariant && (
              <span className="text-[11px] font-mono text-[#44c2cf] flex items-center gap-1 uppercase tracking-wider shrink-0 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Seleccionado
              </span>
            )}
          </div>

          {/* Source Filter Switch */}
          <div className="flex p-0.5 bg-[#0a0a0a] border border-[#262626] rounded-sm gap-1">
            <button
              type="button"
              onClick={() => {
                setSearchSource('pending');
                setPendingPage(1);
                setSelectedVariant("");
                setSelectedOrderItemId(null);
              }}
              className={`flex-1 py-1.5 px-2 text-[11px] font-mono uppercase tracking-wider rounded-sm transition-all flex items-center justify-center gap-1.5 ${
                searchSource === 'pending'
                  ? 'bg-[#44c2cf] text-black font-bold shadow-[0_0_10px_rgba(68,194,207,0.25)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Pedidos Pendientes</span>
              {pendingOrderItems.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-sm text-[10px] font-bold ${
                  searchSource === 'pending' ? 'bg-black text-[#44c2cf]' : 'bg-[#44c2cf]/20 text-[#44c2cf]'
                }`}>
                  {pendingOrderItems.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchSource('catalog');
                setCatalogPage(1);
                setSelectedVariant("");
                setSelectedOrderItemId(null);
              }}
              className={`flex-1 py-1.5 px-2 text-[11px] font-mono uppercase tracking-wider rounded-sm transition-all flex items-center justify-center gap-1.5 ${
                searchSource === 'catalog'
                  ? 'bg-[#44c2cf] text-black font-bold shadow-[0_0_10px_rgba(68,194,207,0.25)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Inventario General</span>
              {variants.length > 0 && (
                <span className={`px-1.5 py-0.2 rounded-sm text-[10px] font-bold ${
                  searchSource === 'catalog' ? 'bg-black text-[#44c2cf]' : 'bg-gray-700 text-gray-200'
                }`}>
                  {variants.length}
                </span>
              )}
            </button>
          </div>

          {/* Live Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
            <input
              type="text"
              placeholder={searchSource === 'pending' 
                ? "Buscar por folio (#100016), modelo, talla o cliente..." 
                : "Buscar por modelo, talla o color..."}
              className="w-full max-w-full min-w-0 bg-[#050505] border border-[#262626] rounded-sm pl-8 pr-3 py-2 text-white text-xs font-mono placeholder-gray-500 focus:border-[#44c2cf] focus:outline-none transition-colors box-border"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPendingPage(1);
                setCatalogPage(1);
              }}
            />
          </div>

          {/* List: Mode A (Pares en Pedidos Pendientes) */}
          {searchSource === 'pending' && (
            <div className="space-y-2">
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {filteredPendingItems.length === 0 ? (
                  <div className="p-4 text-center bg-[#070707] border border-[#262626] rounded-sm text-xs font-mono text-gray-400">
                    {pendingOrderItems.length === 0 ? (
                      <div className="py-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-1.5" />
                        <p className="text-gray-300 font-bold">Sin pares pendientes en pedidos</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">Todos los pedidos activos ya tienen sus tarjetas RFID asignadas.</p>
                      </div>
                    ) : (
                      <span>No se encontraron artículos con ese filtro.</span>
                    )}
                  </div>
                ) : (
                  paginatedPendingItems.map(item => {
                    const isSelected = selectedOrderItemId === item.orderItemId;
                    return (
                      <button
                        key={item.orderItemId}
                        type="button"
                        onClick={() => handleSelectPendingItem(item)}
                        className={`w-full text-left p-2.5 rounded-sm border transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#101920] border-[#44c2cf] shadow-[0_0_12px_rgba(68,194,207,0.15)]'
                            : 'bg-[#060606] border-[#222] hover:border-[#333] hover:bg-[#0c0c0c]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-11 h-11 object-cover rounded-sm bg-[#111] border border-[#262626] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-sm bg-[#181818] border border-[#333] text-gray-200">
                                #{item.orderFolio}
                              </span>
                              <span className="text-[11px] font-mono text-gray-400 truncate max-w-[140px] sm:max-w-[200px]">
                                {item.customerEmail}
                              </span>
                            </div>
                            <p className="text-xs font-heading font-bold text-white uppercase tracking-wide truncate mt-0.5">
                              {item.productName}
                            </p>
                            <p className="text-[11px] font-mono text-gray-400">
                              Talla: <span className="text-white font-bold">{item.sizeUs} US</span> • {item.colorName}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {item.quantity > 1 ? (
                            <div className="space-y-0.5">
                              <span className="inline-block text-[10px] font-mono uppercase font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-sm border border-amber-500/30">
                                Falta {item.missingCount} de {item.quantity} pares
                              </span>
                              <p className="text-[10px] font-mono text-gray-500">
                                Asignados: {item.assignedCount}/{item.quantity}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-block text-[10px] font-mono uppercase font-bold text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-sm border border-[#44c2cf]/30">
                              Requiere Tarjeta
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Pagination for Pending Orders */}
              {filteredPendingItems.length > 0 && (
                <div className="border border-[#222] rounded-sm overflow-hidden">
                  <TablePagination
                    currentPage={pendingPage}
                    totalItems={filteredPendingItems.length}
                    pageSize={pendingPageSize}
                    pageSizeOptions={[5, 10, 20]}
                    onPageChange={setPendingPage}
                    onPageSizeChange={setPendingPageSize}
                    itemLabel="pedidos pendientes"
                  />
                </div>
              )}
            </div>
          )}

          {/* List: Mode B (Catálogo General / Bodega) */}
          {searchSource === 'catalog' && (
            <div className="space-y-2">
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {filteredVariants.length === 0 ? (
                  <div className="p-4 text-center bg-[#070707] border border-[#262626] rounded-sm text-xs font-mono text-gray-400">
                    No se encontraron variantes en el catálogo con ese filtro.
                  </div>
                ) : (
                  paginatedVariants.map(v => {
                    const isSelected = selectedVariant === v.id && !selectedOrderItemId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVariant(v.id)}
                        className={`w-full text-left p-2.5 rounded-sm border transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#101920] border-[#44c2cf] shadow-[0_0_12px_rgba(68,194,207,0.15)]'
                            : 'bg-[#060606] border-[#222] hover:border-[#333] hover:bg-[#0c0c0c]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {v.imageUrl && (
                            <img
                              src={v.imageUrl}
                              alt={v.product.name}
                              className="w-10 h-10 object-cover rounded-sm bg-[#111] border border-[#262626] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-heading font-bold text-white uppercase tracking-wide truncate">
                              {v.product.name}
                            </p>
                            <p className="text-[11px] font-mono text-gray-400">
                              Color: {v.colorName} • Talla: <span className="text-white font-bold">{v.sizeUs} US</span>
                            </p>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 bg-[#121212] px-2 py-0.5 rounded-sm border border-[#222] shrink-0">
                          Bodega
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Pagination for General Inventory Variants */}
              {filteredVariants.length > 0 && (
                <div className="border border-[#222] rounded-sm overflow-hidden">
                  <TablePagination
                    currentPage={catalogPage}
                    totalItems={filteredVariants.length}
                    pageSize={catalogPageSize}
                    pageSizeOptions={[5, 10, 20]}
                    onPageChange={setCatalogPage}
                    onPageSizeChange={setCatalogPageSize}
                    itemLabel="variantes"
                  />
                </div>
              )}
            </div>
          )}

          {/* Selection Banner */}
          {selectedVariantObj && (
            <div className="p-3 bg-[#091417] border border-[#44c2cf]/40 rounded-sm flex items-center justify-between gap-3 text-xs font-mono">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-[#44c2cf] tracking-wider block">
                  {selectedOrderItemObj 
                    ? `Destino: Pedido #${selectedOrderItemObj.orderFolio} (${selectedOrderItemObj.customerEmail})` 
                    : "Destino: Stock General de Bodega"}
                </span>
                <p className="text-white font-bold uppercase truncate mt-0.5">
                  {selectedVariantObj.product.name} • Talla {selectedVariantObj.sizeUs} US
                </p>
                {selectedOrderItemObj && selectedOrderItemObj.quantity > 1 && (
                  <p className="text-amber-400 text-[11px] mt-0.5">
                    Registrando Par {selectedOrderItemObj.assignedCount + 1} de {selectedOrderItemObj.quantity}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedVariant("");
                  setSelectedOrderItemId(null);
                  setDetectedUid(null);
                }}
                className="text-gray-400 hover:text-white text-[11px] underline shrink-0"
              >
                Cambiar
              </button>
            </div>
          )}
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
          /* Step 2: Tag Detected - Pending Confirmation or Rejected */
          <div className={`p-3.5 sm:p-5 card-urbiko rounded-sm border-2 relative duration-200 w-full max-w-full min-w-0 overflow-hidden ${
            tagValidation && !tagValidation.available
              ? 'border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.25)] bg-[#120606]'
              : 'border-[#44c2cf]/60 shadow-[0_0_20px_rgba(68,194,207,0.15)]'
          }`}>
            <div className="flex items-start justify-between gap-2 mb-3">
              {tagValidation && !tagValidation.available ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="p-2 rounded-sm bg-red-950 text-red-400 border border-red-500/50 shrink-0">
                    <Ban className="w-4 h-4 sm:w-5 sm:h-5 text-red-400 animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-400 bg-red-950/80 px-2 py-0.5 rounded-sm border border-red-500/40 inline-block truncate">
                      Tarjeta Rechazada
                    </span>
                    <p className="text-xs font-mono text-red-300 mt-0.5 truncate font-medium">
                      {tagValidation.reason === 'ALREADY_ACTIVE' ? 'Ya vinculada a otro calzado' : 'Tarjeta en lista negra / baja'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="p-2 rounded-sm bg-[#44c2cf]/20 text-[#44c2cf] shrink-0">
                    <Cpu className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#44c2cf] bg-[#44c2cf]/10 px-2 py-0.5 rounded-sm border border-[#44c2cf]/30 inline-block truncate">
                      Tag NFC Detectado
                    </span>
                    <p className="text-xs font-mono text-gray-300 mt-0.5 truncate">
                      {checkingTag ? 'Verificando disponibilidad...' : 'Pendiente de confirmación'}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleDiscard}
                className="text-gray-400 hover:text-red-400 p-1.5 rounded-sm hover:bg-white/5 transition-colors shrink-0"
                title="Descartar lectura"
              >
                <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Checking Status Banner */}
            {checkingTag && (
              <div className="flex items-center gap-2 p-2.5 bg-[#0a0a0a] border border-[#262626] rounded-sm text-xs font-mono text-gray-300 mb-3 animate-pulse">
                <RefreshCcw className="w-3.5 h-3.5 animate-spin text-[#44c2cf] shrink-0" />
                <span className="truncate">Consultando estado criptográfico del tag en el sistema...</span>
              </div>
            )}

            {/* Display Detected UID */}
            <div className={`rounded-sm p-3 border mb-3 w-full max-w-full overflow-hidden ${
              tagValidation && !tagValidation.available
                ? 'bg-[#0a0404] border-red-900/60'
                : 'bg-[#050505] border-[#262626]'
            }`}>
              <span className="text-[10px] font-mono uppercase font-bold text-gray-400 tracking-wider block mb-1">
                UID de Hardware (Inmutable 13.56 MHz):
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold tracking-wider break-all select-all flex flex-col sm:flex-row sm:items-center justify-between gap-1 w-full max-w-full">
                <span className={`break-all ${tagValidation && !tagValidation.available ? 'text-red-400 line-through' : 'text-[#44c2cf]'}`}>
                  {detectedUid}
                </span>
                <span className={`text-[10px] font-mono self-start sm:self-auto shrink-0 px-1.5 py-0.5 rounded-sm font-bold border ${
                  tagValidation && !tagValidation.available
                    ? 'bg-red-950/60 text-red-400 border-red-500/40'
                    : 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/20'
                }`}>
                  {tagValidation && !tagValidation.available ? 'RECHAZADO' : 'NFC'}
                </span>
              </div>
            </div>

            {/* Prominent Visual Alert when Tag is Rejected */}
            {tagValidation && !tagValidation.available && (
              <div className="p-3.5 sm:p-4 bg-[#1e0707] border-2 border-red-500 rounded-sm mb-3 shadow-[0_0_20px_rgba(239,68,68,0.2)] animate-in fade-in slide-in-from-top-1 duration-200">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-sm bg-red-950 text-red-400 border border-red-500/40 shrink-0 mt-0.5">
                    <ShieldAlert className="w-5 h-5 text-red-400" />
                  </div>
                  <div className="space-y-2 text-xs font-mono w-full min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-heading font-extrabold uppercase tracking-wider text-red-400">
                        {tagValidation.reason === 'ALREADY_ACTIVE'
                          ? '⛔ Tag No Disponible: Ya Asociado'
                          : '🚫 Tag Inválido: Lista Negra / Baja'}
                      </h4>
                      <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold tracking-wider bg-red-950 text-red-300 border border-red-800 rounded-sm">
                        Bloqueo Antifraude
                      </span>
                    </div>

                    <p className="text-gray-200 text-xs leading-relaxed font-medium break-words">
                      {tagValidation.error}
                    </p>

                    {tagValidation.boundItem && (
                      <div className="p-2.5 bg-[#0a0303] border border-red-900/60 rounded-sm text-[11px] text-gray-300 space-y-1">
                        <span className="text-red-400 font-bold uppercase tracking-wider text-[10px] block">
                          Calzado al que pertenece actualmente:
                        </span>
                        <p className="text-white font-bold text-xs">{tagValidation.boundItem.productName} {tagValidation.boundItem.sizeUs ? `(Talla US ${tagValidation.boundItem.sizeUs})` : ''}</p>
                        <p className="text-gray-400">
                          Número de Serie Físico: <span className="text-[#44c2cf] font-mono font-bold">{tagValidation.boundItem.serialNumber}</span>
                        </p>
                      </div>
                    )}

                    <div className="pt-1 border-t border-red-900/40 text-[11px] text-red-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                      <span>Por favor descarte esta tarjeta y acerque un tag nuevo que no esté en uso.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message from Submit / Server Action */}
            {feedback.type === 'error' && (!tagValidation || tagValidation.available) && (
              <div className="p-3.5 bg-red-950/50 border-2 border-red-500 rounded-sm mb-3 text-xs font-mono flex items-start gap-2.5 shadow-[0_0_15px_rgba(239,68,68,0.2)] animate-in fade-in duration-200">
                <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 min-w-0">
                  <p className="font-heading font-bold uppercase tracking-wider text-red-400 text-xs">Error en la Vinculación:</p>
                  <p className="text-gray-200 break-words">{feedback.message}</p>
                </div>
              </div>
            )}

            {/* Target Product Summary (when not rejected or as reference) */}
            {selectedVariantObj && (
              <div className="bg-[#0a0a0a] rounded-sm p-3 border border-[#262626] mb-3 text-xs font-mono w-full max-w-full overflow-hidden">
                <span className="text-gray-500 block text-[10px] uppercase tracking-wider mb-0.5">Asignar a:</span>
                <p className="text-white font-heading font-bold uppercase tracking-wide break-words">{selectedVariantObj.product.name}</p>
                <p className="text-gray-400 text-[11px] mt-0.5 break-words">Color: {selectedVariantObj.colorName} • Talla: {selectedVariantObj.sizeUs} US</p>
                {selectedOrderItemObj && (
                  <p className="text-[#44c2cf] text-[11px] mt-1 font-bold">
                    Pedido Folio #{selectedOrderItemObj.orderFolio} ({selectedOrderItemObj.customerEmail})
                    {selectedOrderItemObj.quantity > 1 && ` — Par ${selectedOrderItemObj.assignedCount + 1} de ${selectedOrderItemObj.quantity}`}
                  </p>
                )}
              </div>
            )}

            {/* Antifraud Alert (only if tag is valid/pending) */}
            {(!tagValidation || tagValidation.available) && (
              <div className="flex items-start gap-2 text-[11px] font-mono text-amber-300/90 bg-amber-950/20 border-l-2 border-amber-500 rounded-sm p-2.5 mb-4 w-full max-w-full break-words">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                <span className="break-words">Verifica que el UID corresponda al calzado físico antes de autorizar. Evita registrar tarjetas bancarias o tags ajenos.</span>
              </div>
            )}

            {/* Action Buttons: If rejected vs valid */}
            {tagValidation && !tagValidation.available ? (
              <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-full">
                <button
                  type="button"
                  disabled={true}
                  className="opacity-50 cursor-not-allowed bg-red-950/40 border border-red-500/30 text-red-400 flex-1 py-2.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                  <span>Vinculación Bloqueada</span>
                </button>

                <button
                  type="button"
                  onClick={handleDiscard}
                  className="btn-primary py-2.5 px-4 rounded-sm text-xs font-mono uppercase tracking-wider shrink-0 bg-red-600 hover:bg-red-500 text-white border-red-500 flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Descartar y Escanear Otra</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-full">
                <button
                  type="button"
                  onClick={handleConfirmBinding}
                  disabled={loading || checkingTag}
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
            )}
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

            {feedback.type === 'error' && (
              <div className="w-full p-3 bg-red-950/40 border-2 border-red-500/60 rounded-sm flex items-start gap-2.5 text-xs font-mono text-red-300 mb-3 shadow-[0_0_15px_rgba(239,68,68,0.15)] animate-in fade-in duration-200">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-left">
                  <p className="font-heading font-bold text-red-400 uppercase tracking-wider">Aviso de Tarjeta:</p>
                  <p className="text-gray-200">{feedback.message}</p>
                </div>
              </div>
            )}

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
