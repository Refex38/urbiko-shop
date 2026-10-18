"use client";

import { useState } from "react";
import { Users, ShoppingBag, DollarSign, Package, Calendar, ArrowRight, Activity, TrendingUp } from "lucide-react";
import Link from "next/link";

export default function DashboardClient({
  stats,
  recentOrders,
  recentUsers
}: {
  stats: any,
  recentOrders: any[],
  recentUsers: any[]
}) {
  const [activeTab, setActiveTab] = useState<'orders' | 'users'>('orders');

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="card-urbiko rounded-sm p-5 relative overflow-hidden group hover:border-[#44c2cf] transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-15 transition-opacity">
            <DollarSign className="w-16 h-16 text-[#44c2cf]" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-mono uppercase tracking-wider text-xs">Ingresos Totales</h3>
            <span className="font-mono text-[10px] text-[#44c2cf] tracking-wider px-1.5 py-0.5 rounded-sm bg-[#44c2cf]/10 border border-[#44c2cf]/20 font-bold">REV</span>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-extrabold text-white font-mono mb-1">
            ${(stats.totalRevenueCents / 100).toFixed(2)}
          </p>
          <p className="text-[11px] font-mono text-[#44c2cf] flex items-center">
            <TrendingUp className="w-3 h-3 mr-1" /> Flujo Acumulado
          </p>
        </div>

        <div className="card-urbiko rounded-sm p-5 relative overflow-hidden group hover:border-amber-400 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-15 transition-opacity">
            <ShoppingBag className="w-16 h-16 text-amber-400" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-mono uppercase tracking-wider text-xs">Pendientes</h3>
            <span className="font-mono text-[10px] text-amber-400 tracking-wider px-1.5 py-0.5 rounded-sm bg-amber-400/10 border border-amber-400/20 font-bold">QUEUE</span>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-extrabold text-white mb-1">{stats.pendingOrders}</p>
          <p className="text-[11px] font-mono text-amber-400 flex items-center">
            <Activity className="w-3 h-3 mr-1" /> Por Recolectar
          </p>
        </div>

        <div className="card-urbiko rounded-sm p-5 relative overflow-hidden group hover:border-purple-400 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-15 transition-opacity">
            <Package className="w-16 h-16 text-purple-400" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-mono uppercase tracking-wider text-xs">Total Pedidos</h3>
            <span className="font-mono text-[10px] text-purple-400 tracking-wider px-1.5 py-0.5 rounded-sm bg-purple-400/10 border border-purple-400/20 font-bold">ORDS</span>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-extrabold text-white mb-1">{stats.totalOrders}</p>
          <p className="text-[11px] font-mono text-purple-400 flex items-center">
            <Calendar className="w-3 h-3 mr-1" /> Histórico Global
          </p>
        </div>

        <div className="card-urbiko rounded-sm p-5 relative overflow-hidden group hover:border-sky-400 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-15 transition-opacity">
            <Users className="w-16 h-16 text-sky-400" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-mono uppercase tracking-wider text-xs">Usuarios</h3>
            <span className="font-mono text-[10px] text-sky-400 tracking-wider px-1.5 py-0.5 rounded-sm bg-sky-400/10 border border-sky-400/20 font-bold">USRS</span>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-extrabold text-white mb-1">{stats.totalUsers}</p>
          <p className="text-[11px] font-mono text-sky-400 flex items-center">
            <Users className="w-3 h-3 mr-1" /> Clientes Registrados
          </p>
        </div>
      </div>

      <div className="card-urbiko rounded-sm overflow-hidden">
        <div className="border-b border-[#262626] bg-[#0c0c0c] p-3 sm:p-4 flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-mono uppercase tracking-wider transition-colors ${
              activeTab === 'orders'
                ? 'bg-[#1a1a1a] text-white border border-[#44c2cf]/40 shadow-[0_0_10px_rgba(68,194,207,0.1)]'
                : 'text-gray-500 hover:text-white border border-transparent'
            }`}
          >
            Últimos Pedidos
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-mono uppercase tracking-wider transition-colors ${
              activeTab === 'users'
                ? 'bg-[#1a1a1a] text-white border border-[#44c2cf]/40 shadow-[0_0_10px_rgba(68,194,207,0.1)]'
                : 'text-gray-500 hover:text-white border border-transparent'
            }`}
          >
            Usuarios Recientes
          </button>
        </div>

        <div className="p-0 overflow-x-auto">
          {activeTab === 'orders' && (
            <table className="w-full text-left text-xs sm:text-sm text-gray-400">
              <thead className="bg-[#0a0a0a] text-[11px] font-mono uppercase tracking-wider text-gray-500 border-b border-[#262626]">
                <tr>
                  <th className="px-4 sm:px-6 py-3 font-medium">Folio / ID</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Cliente</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Fecha</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Total</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Estado</th>
                  <th className="px-4 sm:px-6 py-3 font-medium text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1f1f]">
                {recentOrders.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center font-mono text-xs">No hay pedidos recientes.</td></tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#141414] transition-colors">
                      <td className="px-4 sm:px-6 py-3.5 font-mono text-white text-xs">
                        {order.orderNumber ? `#${order.orderNumber}` : `${order.id.slice(0, 8)}...`}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-white text-xs sm:text-sm">
                        {order.customerEmail}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 font-mono text-xs text-gray-400">
                        {new Date(String(order.createdAt)).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 font-mono text-white text-xs sm:text-sm font-bold">${(order.totalCents / 100).toFixed(2)}</td>
                      <td className="px-4 sm:px-6 py-3.5">
                        <span className={`px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                          order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                          order.status === 'cancelled' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                          order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
                          'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}>
                          {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Pendiente'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-right">
                        <Link href={`/admin/orders/${order.id}`} className="text-[#44c2cf] hover:text-[#5ce1ee] inline-flex items-center text-xs font-mono uppercase tracking-wider">
                          Ver <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'users' && (
            <table className="w-full text-left text-xs sm:text-sm text-gray-400">
              <thead className="bg-[#0a0a0a] text-[11px] font-mono uppercase tracking-wider text-gray-500 border-b border-[#262626]">
                <tr>
                  <th className="px-4 sm:px-6 py-3 font-medium">ID Usuario</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Nombre</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Rol</th>
                  <th className="px-4 sm:px-6 py-3 font-medium">Estado</th>
                  <th className="px-4 sm:px-6 py-3 font-medium text-right">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1f1f]">
                {recentUsers.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center font-mono text-xs">No hay usuarios recientes.</td></tr>
                ) : (
                  recentUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#141414] transition-colors">
                      <td className="px-4 sm:px-6 py-3.5 font-mono text-white text-xs">{user.id.slice(0, 8)}...</td>
                      <td className="px-4 sm:px-6 py-3.5 text-white font-medium text-xs sm:text-sm">
                        {user.firstName} {user.lastName}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5">
                        <span className={`px-2 py-0.5 rounded-sm text-[11px] font-mono tracking-wider uppercase border ${
                          user.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' : 'bg-[#1a1a1a] text-gray-400 border-[#262626]'
                        }`}>
                          {user.role === 'admin' ? 'ADMIN' : 'CLIENTE'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5">
                        {user.isBanned ? (
                          <span className="bg-red-500/10 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-sm text-[11px] font-mono uppercase">Baneado</span>
                        ) : (
                          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-sm text-[11px] font-mono uppercase">Activo</span>
                        )}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-right font-mono text-xs text-gray-400">
                        {new Date(String(user.createdAt)).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
