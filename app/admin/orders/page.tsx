import Link from "next/link";
import { db } from "@/src/prisma/db";
import { ShoppingCart } from "lucide-react";
import AutoRefresh from "@/components/admin/AutoRefresh";
import OrdersTableClient from "@/components/admin/OrdersTableClient";

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const rawOrders = await db.orm.public.Orders
    .include('orderItems', q => q.include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags'))))
    .all();

  const orders = rawOrders.map((order) => {
    const orderNumStr = String(order.orderNumber);
    const itemsCount = order.orderItems?.length || 0;
    const preparedCount = (order.orderItems || []).filter((item: any) =>
      item.orderItemUnits?.length > 0 && item.orderItemUnits[0].unit?.rfidTags?.some((t: any) => t.status === 'active')
    ).length;
    const isAllPrepared = itemsCount > 0 && preparedCount === itemsCount;

    return {
      id: order.id,
      orderNumber: orderNumStr,
      placedAt: String(order.placedAt),
      customerEmail: order.customerEmail,
      totalCents: order.totalCents,
      paymentStatus: order.paymentStatus,
      status: order.status,
      itemsCount,
      preparedCount,
      isAllPrepared
    };
  });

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

      <OrdersTableClient orders={orders} />
    </div>
  );
}

