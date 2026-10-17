import Link from "next/link";
import { db } from "@/src/prisma/db";
import AssignDateForm from "@/components/admin/AssignDateForm";
import { ShoppingCart } from "lucide-react";
import AutoRefresh from "@/components/admin/AutoRefresh";

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const orders = await db.orm.public.Orders
    .include('orderItems', q => q.include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags'))))
    .all();

  orders.sort((a, b) => new Date(String(b.placedAt)).getTime() - new Date(String(a.placedAt)).getTime());

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <AutoRefresh intervalMs={10000} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4 border-b border-[#262626] pb-6">
        <div className="flex items-center">
          <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7 text-[#44c2cf] mr-3" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white uppercase tracking-wider">Gestión de Pedidos</h1>
            <p className="text-xs font-mono text-gray-500 mt-0.5">DISPATCH // CLICK & COLLECT CONSOLE</p>
          </div>
        </div>
        <Link href="/admin/orders/deliver" className="btn-primary text-xs font-mono uppercase tracking-widest px-4 py-2.5 rounded-sm inline-flex items-center justify-center">
          Escanear / Entregar Pedido
        </Link>
      </div>

      <div className="card-urbiko rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#1f1f1f]">
            <thead className="bg-[#0c0c0c] border-b border-[#262626]">
              <tr>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Folio
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Fecha
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Cliente
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Total
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Pago
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Custodia NFC
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Estado
                </th>
                <th scope="col" className="px-4 sm:px-6 py-3.5 text-left text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider">
                  Acción / Despacho
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1f1f] bg-[#000000]">
              {orders.map((order) => {
                const orderNumStr = String(order.orderNumber);
                const itemsCount = order.orderItems?.length || 0;
                const preparedCount = (order.orderItems || []).filter((item: any) =>
                  item.orderItemUnits?.length > 0 && item.orderItemUnits[0].unit?.rfidTags?.some((t: any) => t.status === 'active')
                ).length;

                const isAllPrepared = itemsCount > 0 && preparedCount === itemsCount;

                return (
                  <tr key={order.id} className="hover:bg-[#141414] transition-colors">
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <Link href={`/admin/orders/${order.id}`} className="text-[#44c2cf] hover:text-[#5ce1ee] font-mono font-bold text-xs sm:text-sm">
                        #{orderNumStr}
                      </Link>
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-xs font-mono text-gray-400">
                      {new Date(String(order.placedAt)).toLocaleDateString()}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <div className="text-xs sm:text-sm text-white font-medium">{order.customerEmail}</div>
                      <div className="text-[11px] font-mono text-gray-500">{itemsCount} artículo(s)</div>
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm font-mono text-[#44c2cf] font-bold">
                      ${(order.totalCents / 100).toFixed(2)}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${order.paymentStatus === 'paid'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                        }`}>
                        {order.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      {order.status === 'delivered' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          Entregado
                        </span>
                      ) : isAllPrepared ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-[#44c2cf]/10 text-[#44c2cf] border border-[#44c2cf]/30 font-bold">
                          Tag Asignado ({preparedCount}/{itemsCount})
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          Pendiente Bodega ({preparedCount}/{itemsCount})
                        </span>
                      )}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${order.status === 'delivered'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : order.status === 'cancelled'
                          ? 'bg-red-500/10 text-red-400 border-red-500/30'
                          : order.status === 'ready_for_pickup'
                            ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}>
                        {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <AssignDateForm orderId={order.id} status={order.status} />
                        {order.status !== 'cancelled' && (
                          <Link
                            href={`/admin/orders/deliver?folio=${orderNumStr}`}
                            className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider text-[#44c2cf] hover:text-black hover:bg-[#44c2cf] border border-[#44c2cf]/40 rounded-sm transition-colors"
                          >
                            Despachar
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {orders.length === 0 && (
            <div className="p-8 text-center font-mono text-xs text-gray-500">
              No hay pedidos en la base de datos.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
