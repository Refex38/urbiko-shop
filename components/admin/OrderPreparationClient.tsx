"use client";

import { useState, useTransition } from "react";
import { Tag, CheckCircle2, AlertTriangle, Box, Loader2, ArrowRight } from "lucide-react";
import { assignUnitToOrderItem, unassignUnitFromOrderItem } from "@/app/actions/admin";

interface OrderItemData {
  id: string;
  productName: string;
  sizeUs: string;
  colorName: string;
  quantity: number;
  imageUrl: string;
  assignedUnit: {
    id: string;
    serialNumber: string;
    tagEpc: string;
  } | null;
  availableUnits: Array<{
    id: string;
    serialNumber: string;
    tagEpc: string | null;
    hasActiveTag: boolean;
  }>;
}

interface OrderPreparationClientProps {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  items: OrderItemData[];
}

export default function OrderPreparationClient({
  orderId,
  orderNumber,
  orderStatus,
  items
}: OrderPreparationClientProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedUnits, setSelectedUnits] = useState<Record<string, string>>({});
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const isDelivered = orderStatus === 'delivered';
  const isCancelled = orderStatus === 'cancelled';

  const handleAssign = (orderItemId: string) => {
    const unitId = selectedUnits[orderItemId];
    if (!unitId) return;

    setStatusFeedback(null);
    startTransition(async () => {
      const res = await assignUnitToOrderItem(orderItemId, unitId);
      if (res.success) {
        setStatusFeedback({ type: 'success', msg: `Par físico S/N ${res.unit?.serialNumber} asignado exitosamente al pedido.` });
      } else {
        setStatusFeedback({ type: 'error', msg: res.error || 'Error al asignar el par físico.' });
      }
    });
  };

  const handleUnassign = (orderItemId: string, unitId: string) => {
    if (!confirm("¿Deseas desvincular este par físico del pedido? El par volverá a inventario disponible.")) return;

    setStatusFeedback(null);
    startTransition(async () => {
      const res = await unassignUnitFromOrderItem(orderItemId, unitId);
      if (res.success) {
        setStatusFeedback({ type: 'success', msg: 'Par físico desvinculado. Queda disponible en bodega.' });
      } else {
        setStatusFeedback({ type: 'error', msg: res.error || 'Error al desvincular.' });
      }
    });
  };

  return (
    <div className="card-urbiko rounded-sm overflow-hidden border border-[#262626]">
      <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626] flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
          <Box className="w-4 h-4 mr-2 text-[#44c2cf]" />
          Preparación en Bodega // Asignación de Calzado & NFC
        </h2>
        <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase">
          PICKING & CUSTODIA
        </span>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        <p className="text-xs font-mono text-gray-400">
          Asigna los pares físicos con chip NFC que serán apartados para este pedido antes de que el cliente acuda a mostrador.
        </p>

        {statusFeedback && (
          <div className={`p-3 rounded-sm font-mono text-xs flex items-center gap-2 ${
            statusFeedback.type === 'success'
              ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/40 border border-red-500/40 text-red-300'
          }`}>
            {statusFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{statusFeedback.msg}</span>
          </div>
        )}

        <div className="space-y-4">
          {items.map((item) => {
            const hasAssigned = Boolean(item.assignedUnit);
            const taggedAvailable = item.availableUnits.filter(u => u.hasActiveTag);

            return (
              <div
                key={item.id}
                className="p-4 rounded-sm bg-[#050505] border border-[#262626] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-14 h-14 object-cover rounded-sm bg-[#111] border border-[#262626] shrink-0"
                  />
                  <div>
                    <h3 className="text-white font-heading font-bold text-sm uppercase tracking-wide">
                      {item.productName}
                    </h3>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">
                      Talla: <span className="text-white font-bold">{item.sizeUs} US</span> | Color: {item.colorName || 'Default'}
                    </p>

                    {hasAssigned && item.assignedUnit && (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-sm bg-[#101920] border border-[#44c2cf]/40 text-xs font-mono text-[#44c2cf]">
                        <Tag className="w-3.5 h-3.5" />
                        <span>S/N: {item.assignedUnit.serialNumber}</span>
                        <span className="text-gray-600">•</span>
                        <span>UID: {item.assignedUnit.tagEpc}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-full sm:w-auto flex flex-col items-start sm:items-end gap-2">
                  {hasAssigned && item.assignedUnit ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] uppercase tracking-wider font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Par Apartado
                      </span>
                      {!isDelivered && !isCancelled && (
                        <button
                          type="button"
                          onClick={() => handleUnassign(item.id, item.assignedUnit!.id)}
                          disabled={isPending}
                          className="px-2.5 py-1 rounded-sm bg-red-950/20 hover:bg-red-900/40 text-red-400 font-mono text-[11px] uppercase tracking-wider border border-red-900/30 transition-colors disabled:opacity-50"
                        >
                          Cambiar
                        </button>
                      )}
                    </div>
                  ) : isDelivered ? (
                    <span className="text-gray-500 text-xs font-mono">Entregado</span>
                  ) : isCancelled ? (
                    <span className="text-red-500 text-xs font-mono">Cancelado</span>
                  ) : (
                    <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-2">
                      {taggedAvailable.length > 0 ? (
                        <>
                          <select
                            value={selectedUnits[item.id] || ""}
                            onChange={(e) => setSelectedUnits(prev => ({ ...prev, [item.id]: e.target.value }))}
                            className="bg-[#0a0a0a] border border-[#333] text-white text-xs font-mono px-3 py-2 rounded-sm focus:border-[#44c2cf] outline-none"
                          >
                            <option value="">Selecciona par en stock ({taggedAvailable.length} disp.)...</option>
                            {taggedAvailable.map(u => (
                              <option key={u.id} value={u.id}>
                                {u.serialNumber} • UID: {u.tagEpc ? u.tagEpc.slice(0, 12) + '...' : 'Sin Tag'}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleAssign(item.id)}
                            disabled={!selectedUnits[item.id] || isPending}
                            className="btn-primary px-3 py-2 text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                            Asignar
                          </button>
                        </>
                      ) : (
                        <div className="text-xs font-mono text-amber-400 bg-amber-500/10 px-3 py-2 rounded-sm border border-amber-500/30 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Sin pares con tag registrados para esta talla en bodega.</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
