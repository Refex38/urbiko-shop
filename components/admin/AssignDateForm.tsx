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
    return <span className="text-green-400 font-bold text-sm">Entregado</span>;
  }
  
  if (status === 'cancelled') {
    return <span className="text-red-400 font-bold text-sm">Cancelado</span>;
  }
  
  if (status === 'ready_for_pickup') {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-[#44c2cf] font-bold text-sm">Listo para entrega</span>
        <button onClick={handleCancel} disabled={loading} className="text-xs text-red-500 hover:text-red-400 underline self-start disabled:opacity-50">
          Cancelar Pedido
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center px-4 py-2 border border-transparent text-xs font-medium rounded shadow-sm text-black bg-[#44c2cf] hover:bg-[#5ce1ee] focus:outline-none disabled:opacity-50"
        >
          {loading ? "..." : "Aprobar Pago / Compra"}
        </button>
      </form>
      <button onClick={handleCancel} disabled={loading} className="text-xs text-red-500 hover:text-red-400 underline self-start disabled:opacity-50">
        Cancelar Pedido
      </button>
    </div>
  );
}
