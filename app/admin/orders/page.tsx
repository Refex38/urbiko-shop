import Link from "next/link";
import { db } from "@/src/prisma/db";
import AssignDateForm from "@/components/admin/AssignDateForm";
import { ShoppingCart } from "lucide-react";
import AutoRefresh from "@/components/admin/AutoRefresh";

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const orders = await db.orm.public.Orders.include('orderItems').all();
  
  // Ordenar por fecha de compra descendente
  orders.sort((a, b) => new Date(String(b.placedAt)).getTime() - new Date(String(a.placedAt)).getTime());

  return (
    <div className="p-8">
      <AutoRefresh intervalMs={5000} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div className="flex items-center">
          <ShoppingCart className="w-8 h-8 text-[#44c2cf] mr-3" />
          <h1 className="text-3xl font-bold text-white">Gestión de Pedidos</h1>
        </div>
        <Link href="/admin/orders/deliver" className="bg-[#44c2cf] text-black font-bold px-4 py-2 rounded-lg hover:bg-[#5ce1ee] transition-colors">
          Escanear / Entregar Pedido
        </Link>
      </div>

      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#222]">
            <thead className="bg-[#111]">
              <tr>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Folio
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Fecha
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Cliente
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Total
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Pago
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Estado
                </th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Recolección
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222] bg-[#0a0a0a]">
              {orders.map((order) => {
                const pickupDate = (order as any).pickupDate;
                
                return (
                  <tr key={order.id} className="hover:bg-[#111] transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-white font-mono font-bold">#{order.orderNumber}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {new Date(String(order.placedAt)).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-white">{order.customerEmail}</div>
                      <div className="text-xs text-gray-500">{order.orderItems?.length || 0} artículo(s)</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-[#44c2cf] font-bold">
                      ${(order.totalCents / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        order.paymentStatus === 'paid' 
                          ? 'bg-green-500/10 text-green-500 border-green-500/30' 
                          : 'bg-red-500/10 text-red-500 border-red-500/30'
                      }`}>
                        {order.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        order.status === 'delivered' 
                          ? 'bg-green-500/10 text-green-500 border-green-500/30' 
                          : order.status === 'cancelled'
                            ? 'bg-red-500/10 text-red-500 border-red-500/30'
                            : order.status === 'ready_for_pickup' 
                              ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' 
                              : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
                      }`}>
                        {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <AssignDateForm orderId={order.id} status={order.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {orders.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              No hay pedidos en la base de datos.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
