"use client";

import { useState } from "react";
import { assignPickupDate, cancelOrder } from "@/app/actions/admin";
import Link from "next/link";
import { CheckCircle2, QrCode } from "lucide-react";

export default function OrderActionButtons({
  orderId,
  orderNumber,
  status
}: {
  orderId: string;
  orderNumber?: string;
  status: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await assignPickupDate(orderId, new Date().toISOString());
    setLoading(false);
    if (!res.success) {
      alert("Error al aprobar: " + res.error);
    }
  };

  const handleCancel = async () => {
    if (!confirm("¿Seguro que deseas CANCELAR este pedido? Se requerirá hacer un reembolso.")) return;
    setLoading(true);
    const res = await cancelOrder(orderId);
    setLoading(false);
    if (!res.success) {
      alert("Error al cancelar: " + res.error);
    }
  };

  if (status === 'delivered') {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-mono font-medium uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Entregado
        </span>
      </div>
    );
  }

  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-sm text-xs font-mono uppercase tracking-wider bg-red-500/10 text-red-400 border border-red-500/30">
        Cancelado
      </span>
    );
  }

  if (status === 'ready_for_pickup') {
    return (
      <div className="flex items-center gap-2.5 flex-wrap">
        {orderNumber ? (
          <Link
            href={`/admin/orders/deliver?folio=${orderNumber}`}
            className="px-3 py-1.5 text-xs font-mono uppercase tracking-wider font-bold bg-[#44c2cf] hover:bg-[#5ce1ee] text-black rounded-sm transition-colors flex items-center gap-1.5 shadow-[0_0_10px_rgba(68,194,207,0.2)]"
          >
            <QrCode className="w-3.5 h-3.5" />
            Despachar
          </Link>
        ) : null}
        <button
          type="button"
          onClick={handleCancel}
          disabled={loading}
          className="text-[11px] font-mono text-red-400 hover:text-red-300 hover:underline disabled:opacity-50"
        >
          Cancelar Pedido
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={handleAssign}
        disabled={loading}
        className="btn-primary py-1.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider disabled:opacity-50 flex items-center gap-1.5"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        {loading ? "Aprobando..." : "Aprobar Compra"}
      </button>
      <button
        type="button"
        onClick={handleCancel}
        disabled={loading}
        className="text-[11px] font-mono text-red-400 hover:text-red-300 hover:underline disabled:opacity-50"
      >
        Cancelar
      </button>
    </div>
  );
}
