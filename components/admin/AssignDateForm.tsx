"use client";

import { useState } from "react";
import { assignPickupDate, cancelOrder } from "@/app/actions/admin";

export default function OrderActionButtons({ orderId, status }: { orderId: string, status: string }) {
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
    return <span className="text-emerald-400 font-mono font-bold text-xs uppercase tracking-wider">[ ENTREGADO ]</span>;
  }
  
  if (status === 'cancelled') {
    return <span className="text-red-400 font-mono font-bold text-xs uppercase tracking-wider">[ CANCELADO ]</span>;
  }
  
  if (status === 'ready_for_pickup') {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-[#44c2cf] font-mono font-bold text-xs uppercase tracking-wider">[ LISTO ENTREGA ]</span>
        <button onClick={handleCancel} disabled={loading} className="text-[11px] font-mono text-red-400 hover:text-red-300 hover:underline self-start disabled:opacity-50">
          Cancelar Pedido
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
        <button
          type="submit"
          disabled={loading}
          className="btn-primary py-1.5 px-3 rounded-sm text-xs font-mono uppercase tracking-wider disabled:opacity-50"
        >
          {loading ? "..." : "Aprobar Compra"}
        </button>
      </form>
      <button onClick={handleCancel} disabled={loading} className="text-[11px] font-mono text-red-400 hover:text-red-300 hover:underline self-start disabled:opacity-50">
        Cancelar Pedido
      </button>
    </div>
  );
}
