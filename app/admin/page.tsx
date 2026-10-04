import { db } from "@/src/prisma/db";
import { Users, ShoppingBag, DollarSign, Package } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const orders = await db.orm.public.Orders.all();
  
  const totalRevenueCents = orders
    .filter(o => o.paymentStatus === 'paid')
    .reduce((acc, curr) => acc + curr.totalCents, 0);

  const pendingOrders = orders.filter(o => o.fulfillmentStatus === 'unfulfilled').length;
  
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-white mb-8">Resumen General</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Ingresos Totales</h3>
            <div className="p-2 bg-[#44c2cf]/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-[#44c2cf]" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white font-mono">
            ${(totalRevenueCents / 100).toFixed(2)}
          </p>
        </div>

        <div className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Pedidos Pendientes</h3>
            <div className="p-2 bg-yellow-500/10 rounded-lg">
              <ShoppingBag className="w-5 h-5 text-yellow-500" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{pendingOrders}</p>
        </div>

        <div className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Total Pedidos</h3>
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Package className="w-5 h-5 text-purple-500" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{orders.length}</p>
        </div>

        <div className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg opacity-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-400 font-medium">Usuarios Registrados</h3>
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Users className="w-5 h-5 text-blue-500" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">--</p>
          <p className="text-xs text-gray-500 mt-2">Próximamente</p>
        </div>
      </div>
    </div>
  );
}
