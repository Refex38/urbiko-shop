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
    <div className="space-y-8">
      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#0a0a0a] border border-[#222] p-6 rounded-2xl shadow-lg relative overflow-hidden group hover:border-[#44c2cf] transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <DollarSign className="w-16 h-16 text-[#44c2cf]" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-medium text-sm">Ingresos Totales</h3>
          </div>
          <p className="text-3xl font-bold text-white font-mono mb-1">
            ${(stats.totalRevenueCents / 100).toFixed(2)}
          </p>
          <p className="text-xs text-[#44c2cf] flex items-center">
            <TrendingUp className="w-3 h-3 mr-1" /> General
          </p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-6 rounded-2xl shadow-lg relative overflow-hidden group hover:border-yellow-500 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <ShoppingBag className="w-16 h-16 text-yellow-500" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-medium text-sm">Pedidos Pendientes</h3>
          </div>
          <p className="text-3xl font-bold text-white mb-1">{stats.pendingOrders}</p>
          <p className="text-xs text-yellow-500 flex items-center">
            <Activity className="w-3 h-3 mr-1" /> Por recolectar
          </p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-6 rounded-2xl shadow-lg relative overflow-hidden group hover:border-purple-500 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Package className="w-16 h-16 text-purple-500" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-medium text-sm">Total Pedidos</h3>
          </div>
          <p className="text-3xl font-bold text-white mb-1">{stats.totalOrders}</p>
          <p className="text-xs text-purple-500 flex items-center">
            <Calendar className="w-3 h-3 mr-1" /> Histórico
          </p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-6 rounded-2xl shadow-lg relative overflow-hidden group hover:border-blue-500 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Users className="w-16 h-16 text-blue-500" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-gray-400 font-medium text-sm">Usuarios Registrados</h3>
          </div>
          <p className="text-3xl font-bold text-white mb-1">{stats.totalUsers}</p>
          <p className="text-xs text-blue-500 flex items-center">
            <Users className="w-3 h-3 mr-1" /> Clientes activos
          </p>
        </div>
      </div>

      {/* Tabs & Data Tables */}
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl shadow-lg overflow-hidden">
        <div className="border-b border-[#222] p-4 flex gap-4">
          <button 
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'orders' ? 'bg-[#111] text-white border border-[#333]' : 'text-gray-500 hover:text-white'}`}
          >
            Últimos Pedidos
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'users' ? 'bg-[#111] text-white border border-[#333]' : 'text-gray-500 hover:text-white'}`}
          >
            Usuarios Recientes
          </button>
        </div>

        <div className="p-0 overflow-x-auto">
          {activeTab === 'orders' && (
            <table className="w-full text-left text-sm text-gray-400">
              <thead className="bg-[#111] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-4 font-medium">ID Pedido</th>
                  <th className="px-6 py-4 font-medium">Cliente</th>
                  <th className="px-6 py-4 font-medium">Fecha</th>
                  <th className="px-6 py-4 font-medium">Total</th>
                  <th className="px-6 py-4 font-medium">Estado</th>
                  <th className="px-6 py-4 font-medium text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222]">
                {recentOrders.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center">No hay pedidos recientes.</td></tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#111]/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-white text-xs">{order.id.slice(0, 8)}...</td>
                      <td className="px-6 py-4 text-white">
                        {order.customerEmail}
                      </td>
                      <td className="px-6 py-4">
                        {new Date(String(order.createdAt)).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 font-mono text-white">${(order.totalCents / 100).toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          order.status === 'delivered' ? 'bg-green-500/20 text-green-500' :
                          order.status === 'cancelled' ? 'bg-red-500/20 text-red-500' :
                          order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/20 text-[#44c2cf]' :
                          'bg-yellow-500/20 text-yellow-500'
                        }`}>
                          {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Pendiente'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/admin/orders/${order.id}`} className="text-[#44c2cf] hover:text-[#5ce1ee] inline-flex items-center">
                          Ver <ArrowRight className="w-4 h-4 ml-1" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'users' && (
            <table className="w-full text-left text-sm text-gray-400">
              <thead className="bg-[#111] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-4 font-medium">ID Usuario</th>
                  <th className="px-6 py-4 font-medium">Nombre</th>
                  <th className="px-6 py-4 font-medium">Rol</th>
                  <th className="px-6 py-4 font-medium">Estado</th>
                  <th className="px-6 py-4 font-medium text-right">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222]">
                {recentUsers.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center">No hay usuarios recientes.</td></tr>
                ) : (
                  recentUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#111]/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-white text-xs">{user.id.slice(0, 8)}...</td>
                      <td className="px-6 py-4 text-white font-medium">
                        {user.firstName} {user.lastName}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          user.role === 'admin' ? 'bg-purple-500/20 text-purple-500' : 'bg-[#333] text-gray-300'
                        }`}>
                          {user.role === 'admin' ? 'Admin' : 'Cliente'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {user.isBanned ? (
                          <span className="bg-red-500/20 text-red-500 px-2 py-1 rounded text-xs font-medium">Baneado</span>
                        ) : (
                          <span className="bg-green-500/20 text-green-500 px-2 py-1 rounded text-xs font-medium">Activo</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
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
