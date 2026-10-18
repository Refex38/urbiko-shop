"use client";

import { useState, useTransition } from "react";
import { Package, CheckCircle2, QrCode, Tag, Smartphone, AlertTriangle, ShieldCheck, XCircle, RotateCcw, Loader2, Layers } from "lucide-react";
import { verifyAndDeliverOrderWithNfc, revertDelivery, cancelOrder } from "@/app/actions/admin";

interface DeliverVerificationClientProps {
  order: {
    id: string;
    orderNumber: string;
    customerEmail: string;
    status: string;
    orderItems: Array<{
      id: string;
      productName: string;
      sizeUs: string;
      colorName: string;
      quantity: number;
      imageUrl: string;
      assignedUnits?: Array<{
        id: string;
        serialNumber: string;
        tagEpc: string;
      }>;
      assignedUnit: {
        id: string;
        serialNumber: string;
        tagEpc: string;
      } | null;
    }>;
  };
}

export default function DeliverVerificationClient({ order }: DeliverVerificationClientProps) {
  const [isPending, startTransition] = useTransition();
  const [scannedUids, setScannedUids] = useState<Record<string, string>>({});
  const [manualInputs, setManualInputs] = useState<Record<string, string>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [nfcScanningPieceKey, setNfcScanningPieceKey] = useState<string | null>(null);
  const [nfcError, setNfcError] = useState<string | null>(null);
  const [deliverySuccess, setDeliverySuccess] = useState<boolean>(order.status === 'delivered');
  const [generalError, setGeneralError] = useState<string | null>(null);

  const isDelivered = order.status === 'delivered' || deliverySuccess;
  const isCancelled = order.status === 'cancelled';

  // Check if Web NFC is supported in the browser (e.g. Chrome on Android)
  const isWebNfcSupported = typeof window !== "undefined" && "NDEFReader" in window;

  const handleStartWebNfcScan = async (orderItemId: string, pieceIndex: number) => {
    const pieceKey = `${orderItemId}_${pieceIndex}`;
    setNfcScanningPieceKey(pieceKey);
    setNfcError(null);
    setValidationErrors(prev => ({ ...prev, [pieceKey]: "" }));

    if (!isWebNfcSupported) {
      setNfcError("Tu navegador no soporta Web NFC. Puedes ingresar o escanear el UID con un lector USB o teclado.");
      setNfcScanningPieceKey(null);
      return;
    }

    try {
      // @ts-ignore - Web NFC experimental API
      const ndef = new window.NDEFReader();
      await ndef.scan();

      ndef.addEventListener("reading", (event: any) => {
        const rawSerial = event.serialNumber || "";
        const cleanUid = rawSerial.replace(/:/g, "").toUpperCase();

        if (cleanUid) {
          validateAndSetUid(orderItemId, pieceIndex, cleanUid);
        }
        setNfcScanningPieceKey(null);
      });

      ndef.addEventListener("readingerror", () => {
        setNfcError("Error al leer la tarjeta NFC. Intenta acercarla nuevamente a la antena del dispositivo.");
        setNfcScanningPieceKey(null);
      });
    } catch (err: any) {
      console.error("Web NFC Error:", err);
      setNfcError(err.message || "Permiso de NFC denegado o no disponible.");
      setNfcScanningPieceKey(null);
    }
  };

  const validateAndSetUid = (orderItemId: string, pieceIndex: number, inputUid: string) => {
    const pieceKey = `${orderItemId}_${pieceIndex}`;
    const cleanUid = inputUid.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
    if (!cleanUid) {
      setValidationErrors(prev => ({ ...prev, [pieceKey]: "Ingresa un UID de hardware válido (Hexadecimal)." }));
      return;
    }

    // 1. Guard against duplicate UID: 1 physical card cannot be used for 2 different pairs
    const isDuplicate = Object.entries(scannedUids).some(([key, val]) => {
      if (key === pieceKey) return false;
      const existingClean = val.replace(/[^0-9A-F]/g, "").toUpperCase();
      const existingPadded = existingClean.padEnd(24, "0");
      const incomingPadded = cleanUid.padEnd(24, "0");
      return existingClean === cleanUid || existingPadded === incomingPadded;
    });

    if (isDuplicate) {
      setValidationErrors(prev => ({
        ...prev,
        [pieceKey]: `DUPLICADO: La tarjeta física (UID: ${cleanUid}) ya fue escaneada para otro par de este pedido. Cada par requiere una tarjeta RFID única.`
      }));
      return;
    }

    const item = order.orderItems.find(i => i.id === orderItemId);
    if (!item) return;

    // Expected assigned unit in warehouse for this piece
    const assignedUnit = item.assignedUnits?.[pieceIndex] || (pieceIndex === 0 ? item.assignedUnit : null);

    if (assignedUnit && assignedUnit.tagEpc) {
      const expectedClean = assignedUnit.tagEpc.replace(/[^0-9A-F]/g, "").toUpperCase();
      const expectedPadded = expectedClean.padEnd(24, "0");
      const cleanPadded = cleanUid.padEnd(24, "0");

      const isMatch = expectedClean === cleanUid ||
        expectedPadded === cleanPadded ||
        expectedClean.startsWith(cleanUid) ||
        cleanUid.startsWith(expectedClean);

      if (!isMatch) {
        setValidationErrors(prev => ({
          ...prev,
          [pieceKey]: `DISCREPANCIA: La tarjeta física (UID: ${cleanUid}) NO coincide con el par asignado en bodega (UID: ${expectedClean} • S/N: ${assignedUnit.serialNumber}). Verifica la caja física antes de entregar.`
        }));
        return;
      }
    }

    // Match or unassigned (will be validated on server)
    setValidationErrors(prev => ({ ...prev, [pieceKey]: "" }));
    setScannedUids(prev => ({ ...prev, [pieceKey]: cleanUid }));
    setManualInputs(prev => ({ ...prev, [pieceKey]: cleanUid }));
  };

  const totalPiecesCount = order.orderItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const verifiedPiecesCount = order.orderItems.reduce((acc, item) => {
    const qty = item.quantity || 1;
    let count = 0;
    for (let p = 0; p < qty; p++) {
      const key = `${item.id}_${p}`;
      if (scannedUids[key] && scannedUids[key].length >= 8 && !validationErrors[key]) {
        count++;
      }
    }
    return acc + count;
  }, 0);

  const allItemsVerified = totalPiecesCount > 0 && verifiedPiecesCount === totalPiecesCount;

  const handleConfirmDelivery = () => {
    setGeneralError(null);
    const itemScans: Array<{ orderItemId: string; scannedUid: string; pieceIndex: number }> = [];

    order.orderItems.forEach(item => {
      const qty = item.quantity || 1;
      for (let p = 0; p < qty; p++) {
        const key = `${item.id}_${p}`;
        itemScans.push({
          orderItemId: item.id,
          scannedUid: scannedUids[key] || "",
          pieceIndex: p
        });
      }
    });

    startTransition(async () => {
      const res = await verifyAndDeliverOrderWithNfc(order.id, itemScans);
      if (res.success) {
        setDeliverySuccess(true);
      } else {
        setGeneralError(res.error || "Ocurrió un error al confirmar la entrega.");
      }
    });
  };

  const handleRevert = () => {
    if (!confirm("¿Deseas deshacer la entrega de este pedido? El par volverá a estar pendiente.")) return;
    startTransition(async () => {
      const res = await revertDelivery(order.id);
      if (res.success) {
        setDeliverySuccess(false);
        setScannedUids({});
        window.location.reload();
      } else {
        alert(res.error || "Error al revertir");
      }
    });
  };

  const handleCancel = () => {
    if (!confirm("¿Deseas cancelar este pedido? Se marcará como cancelado y reembolsado.")) return;
    startTransition(async () => {
      const res = await cancelOrder(order.id);
      if (res.success) {
        window.location.reload();
      } else {
        alert(res.error || "Error al cancelar");
      }
    });
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden border border-[#262626]">
      {/* Header del Pedido */}
      <div className="p-4 sm:p-6 border-b border-[#262626] bg-[#0c0c0c] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-white uppercase tracking-wide">
              Folio #{order.orderNumber}
            </h2>
            <span className="font-mono text-xs px-2 py-0.5 rounded-sm bg-[#1a1a1a] border border-[#333] text-gray-300">
              Click & Collect
            </span>
          </div>
          <p className="text-gray-400 text-xs font-mono">
            Comprador: <span className="text-white font-medium">{order.customerEmail}</span>
          </p>
        </div>

        <span className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono uppercase tracking-wider border ${isDelivered ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
          isCancelled ? 'bg-red-500/10 text-red-400 border-red-500/30' :
            order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
              'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}>
          {isDelivered ? 'ENTREGADO Y VERIFICADO' :
            isCancelled ? 'PEDIDO CANCELADO' :
              'LISTO PARA ENTREGA EN MOSTRADOR'}
        </span>
      </div>

      <div className="p-4 sm:p-6">
        {/* Banner Informativo del Protocolo */}
        {!isDelivered && !isCancelled && (
          <div className="mb-6 p-4 rounded-sm bg-[#101920] border border-[#44c2cf]/30 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#44c2cf] shrink-0 mt-0.5" />
            <div className="text-xs font-mono leading-relaxed">
              <span className="text-white font-bold uppercase tracking-wider block mb-0.5">
                Protocolo Antifraude: Validación Física Frente al Cliente
              </span>
              <p className="text-gray-300">
                Para completar la entrega, acerque cada tarjeta física NFC o ingrese su UID de hardware.
                Si el pedido incluye más de un par, cada par físico debe verificarse con su propia tarjeta única.
              </p>
            </div>
          </div>
        )}

        {generalError && (
          <div className="mb-6 p-4 rounded-sm bg-red-950/40 border-l-2 border-red-500 text-red-300 font-mono text-xs flex items-start gap-2">
            <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{generalError}</span>
          </div>
        )}

        {nfcError && (
          <div className="mb-6 p-3 rounded-sm bg-amber-950/40 border border-amber-500/40 text-amber-300 font-mono text-xs">
            {nfcError}
          </div>
        )}

        {/* Lista de Artículos a Entregar */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading uppercase tracking-wider text-sm sm:text-base text-white flex items-center">
            <Package className="w-4 h-4 mr-2 text-[#44c2cf]" />
            Artículos del Pedido ({order.orderItems.length})
          </h3>
          <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase font-bold">
            {verifiedPiecesCount} / {totalPiecesCount} PARES VERIFICADOS
          </span>
        </div>

        <div className="space-y-4 mb-6">
          {order.orderItems.map((item) => {
            const qty = item.quantity || 1;
            const pieces = Array.from({ length: qty }, (_, idx) => idx);

            return (
              <div
                key={item.id}
                className="p-4 rounded-sm border bg-[#050505] border-[#262626] space-y-4"
              >
                {/* Encabezado del Producto */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-16 h-16 object-cover rounded-sm bg-[#111] border border-[#262626] shrink-0"
                    />
                    <div>
                      <h4 className="text-white font-heading font-bold text-sm sm:text-base uppercase tracking-wide">
                        {item.productName}
                      </h4>
                      <p className="text-xs font-mono text-gray-400 mt-0.5">
                        Talla: <span className="text-white font-bold">{item.sizeUs} US</span> | Color: {item.colorName || 'Default'} | Cantidad: <span className="text-white font-bold">{qty} {qty === 1 ? 'par' : 'pares'}</span>
                      </p>
                    </div>
                  </div>

                  {qty > 1 && (
                    <span className="text-[10px] font-mono uppercase font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-sm border border-amber-500/30">
                      Múltiples piezas ({qty} pares físicos requeridos)
                    </span>
                  )}
                </div>

                {/* Sub-tarjetas de cada pieza individual */}
                <div className="space-y-3 pt-2">
                  {pieces.map((pIndex) => {
                    const pieceKey = `${item.id}_${pIndex}`;
                    const isPieceVerified = Boolean(scannedUids[pieceKey] && !validationErrors[pieceKey]);
                    const pieceError = validationErrors[pieceKey];
                    const isScanningThis = nfcScanningPieceKey === pieceKey;
                    const assignedUnit = item.assignedUnits?.[pIndex] || (pIndex === 0 ? item.assignedUnit : null);

                    return (
                      <div
                        key={pieceKey}
                        className={`p-3.5 rounded-sm border transition-all ${
                          isDelivered
                            ? 'bg-emerald-950/20 border-emerald-500/40'
                            : isPieceVerified
                              ? 'bg-emerald-950/20 border-emerald-500/40'
                              : pieceError
                                ? 'bg-red-950/20 border-red-500/40'
                                : 'bg-[#090909] border-[#202020]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                              {qty > 1 ? `Par ${pIndex + 1} de ${qty}` : 'Par Físico'}
                            </span>

                            {assignedUnit ? (
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#44c2cf] bg-[#0c0c0c] px-2 py-0.5 rounded-sm border border-[#262626]">
                                <Tag className="w-3 h-3 shrink-0" />
                                <span>S/N: {assignedUnit.serialNumber}</span>
                                <span className="text-gray-600">•</span>
                                <span>UID: {assignedUnit.tagEpc.slice(0, 16)}...</span>
                              </div>
                            ) : (
                              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-sm border border-amber-500/30">
                                Sin apartar en bodega
                              </span>
                            )}
                          </div>

                          <div>
                            {isDelivered ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold uppercase">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Entregado
                              </span>
                            ) : isPieceVerified ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold uppercase">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Tarjeta Verificada
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-[11px] uppercase">
                                <AlertTriangle className="w-3 h-3" /> Falta Escaneo
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Controles de Escaneo / Ingreso de UID */}
                        {!isDelivered && !isCancelled && (
                          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                            <div className="flex-1 relative">
                              <input
                                type="text"
                                value={manualInputs[pieceKey] || ""}
                                onChange={(e) => setManualInputs(prev => ({ ...prev, [pieceKey]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    validateAndSetUid(item.id, pIndex, manualInputs[pieceKey] || "");
                                  }
                                }}
                                placeholder={qty > 1 ? `UID de Tarjeta para Par ${pIndex + 1}...` : "UID de Tarjeta (ej: 793C1293...)"}
                                className="w-full bg-[#050505] border border-[#333] focus:border-[#44c2cf] text-white px-3 py-1.5 rounded-sm text-xs font-mono tracking-wider outline-none uppercase"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => validateAndSetUid(item.id, pIndex, manualInputs[pieceKey] || "")}
                              className="px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#252525] border border-[#333] hover:border-[#44c2cf] text-white text-xs font-mono uppercase tracking-wider rounded-sm transition-colors"
                            >
                              Validar UID
                            </button>

                            {isWebNfcSupported && (
                              <button
                                type="button"
                                onClick={() => handleStartWebNfcScan(item.id, pIndex)}
                                disabled={isScanningThis}
                                className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-sm flex items-center justify-center gap-1.5 transition-colors ${isScanningThis
                                  ? 'bg-[#44c2cf]/20 text-[#44c2cf] border border-[#44c2cf] animate-pulse'
                                  : 'bg-[#121212] hover:bg-[#1a1a1a] border border-[#333] text-[#44c2cf]'
                                  }`}
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                                {isScanningThis ? 'Acerca Tarjeta...' : 'Escanear NFC'}
                              </button>
                            )}
                          </div>
                        )}

                        {/* Error de la Pieza */}
                        {pieceError && (
                          <p className="mt-2 text-[11px] font-mono text-red-400 bg-red-950/40 p-2 rounded-sm border border-red-900/40">
                            {pieceError}
                          </p>
                        )}

                        {/* Éxito de la Pieza */}
                        {isPieceVerified && !isDelivered && (
                          <p className="mt-2 text-[11px] font-mono text-emerald-400 bg-emerald-950/30 p-2 rounded-sm border border-emerald-900/40 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Tarjeta física confirmada: <span className="font-bold">{scannedUids[pieceKey]}</span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Acciones de Entrega */}
        {isDelivered ? (
          <div className="flex flex-col gap-3">
            <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-xs sm:text-sm py-4 rounded-sm flex items-center justify-center uppercase tracking-wider">
              <CheckCircle2 className="w-5 h-5 mr-2" />
              PEDIDO ENTREGADO Y TRANSFERIDO AL CLIENTE
            </div>
            <button
              type="button"
              onClick={handleRevert}
              disabled={isPending}
              className="w-full bg-red-950/20 hover:bg-red-900/40 text-red-400 font-mono uppercase tracking-wider text-xs py-2.5 rounded-sm flex items-center justify-center transition-colors border border-red-900/40 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Deshacer Entrega (Entregado por error)
            </button>
          </div>
        ) : isCancelled ? (
          <div className="w-full bg-red-500/10 border border-red-500/30 text-red-400 font-mono font-bold py-4 rounded-sm flex items-center justify-center text-xs sm:text-sm uppercase tracking-wider">
            ESTE PEDIDO FUE CANCELADO
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleConfirmDelivery}
              disabled={!allItemsVerified || isPending}
              className={`w-full font-mono uppercase tracking-wider font-bold py-4 rounded-sm flex items-center justify-center text-sm sm:text-base transition-all shadow-lg ${allItemsVerified && !isPending
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                : 'bg-[#1a1a1a] text-gray-500 border border-[#262626] cursor-not-allowed'
                }`}
            >
              {isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  PROCESANDO ENTREGA Y REGISTRANDO EN BITÁCORA...
                </>
              ) : allItemsVerified ? (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  CONFIRMAR Y ENTREGAR AL CLIENTE
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2 text-amber-500" />
                  ESCANEE/VALIDE TODAS LAS TARJETAS NFC FRENTE AL CLIENTE PARA DESBLOQUEAR ({verifiedPiecesCount}/{totalPiecesCount})
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={isPending}
              className="w-full bg-transparent hover:bg-red-950/30 text-red-400 font-mono uppercase tracking-wider text-xs py-2.5 rounded-sm flex items-center justify-center transition-colors border border-red-900/30 disabled:opacity-50"
            >
              Cancelar Pedido
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
