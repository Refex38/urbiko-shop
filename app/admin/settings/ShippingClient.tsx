"use client";

import { useState, useTransition } from "react";
import { Truck, Check, X, Plus } from "lucide-react";
import { createShippingMethod, toggleShippingMethodStatus } from "@/app/actions/admin";

export default function ShippingClient({ initialMethods }: { initialMethods: any[] }) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = (id: string, isActive: boolean) => {
    startTransition(() => {
      toggleShippingMethodStatus(id, isActive);
    });
  };

  return (
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl shadow-[0_0_20px_rgba(68,194,207,0.05)] overflow-hidden">
      <div className="p-6 border-b border-[#222]">
        <h2 className="text-xl font-bold text-white flex items-center">
          <Truck className="w-5 h-5 mr-2 text-[#44c2cf]" />
          Tarifas de Envío
        </h2>
      </div>

      <div className="p-6 border-b border-[#222]">
        <form action={createShippingMethod} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm text-gray-400 mb-1">Nombre (ej. Envío Express)</label>
            <input type="text" name="name" required className="w-full bg-[#111] border border-[#333] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#44c2cf]" />
          </div>
          <div className="w-32">
            <label className="block text-sm text-gray-400 mb-1">Precio ($)</label>
            <input type="number" step="0.01" min="0" name="price" required className="w-full bg-[#111] border border-[#333] text-white rounded-lg px-4 py-2 focus:outline-none focus:border-[#44c2cf]" />
          </div>
          <button type="submit" disabled={isPending} className="bg-[#44c2cf] hover:bg-[#5ce1ee] text-black font-bold py-2 px-6 rounded-lg transition-colors flex items-center">
            <Plus className="w-4 h-4 mr-2" /> Agregar
          </button>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-[#111] text-xs uppercase text-gray-500 border-b border-[#222]">
            <tr>
              <th className="px-6 py-4 font-medium">Nombre</th>
              <th className="px-6 py-4 font-medium">Precio</th>
              <th className="px-6 py-4 font-medium">Estado</th>
              <th className="px-6 py-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222]">
            {initialMethods.map((method) => (
              <tr key={method.id} className="hover:bg-[#111]/50 transition-colors">
                <td className="px-6 py-4 text-white">{method.name}</td>
                <td className="px-6 py-4 font-mono">${(method.priceCents / 100).toFixed(2)}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${method.isActive ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                    {method.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleToggle(method.id, method.isActive)}
                    disabled={isPending}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    {method.isActive ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
            {initialMethods.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                  No hay tarifas de envío configuradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
