import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Package, MapPin, ExternalLink } from "lucide-react";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Obtener el perfil
  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();

  // Obtener órdenes del usuario
  const orders = await db.orm.public.Orders
    .where({ userId: user.id })
    .include('orderItems', q => q.include('variant', v => v.include('product')))
    .all();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight font-heading">
            Mi Perfil
          </h1>
          <p className="mt-2 text-gray-400">
            Hola, {profile?.firstName || user.email}
          </p>
        </div>
        <Link 
          href="/profile/settings"
          className="inline-flex items-center justify-center bg-[#111] hover:bg-[#222] border border-[#333] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Ajustes de Perfil
        </Link>
      </div>

      <div className="space-y-12">
        <section>
          <h2 className="text-xl font-bold text-white mb-6 border-b border-[#222] pb-2 flex items-center">
            <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
            Mis Compras Activas (Click & Collect)
          </h2>

          {orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length === 0 ? (
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8 text-center">
              <p className="text-gray-400 mb-4">No tienes compras activas en este momento.</p>
              <Link href="/catalog" className="text-[#44c2cf] font-medium hover:text-[#5ce1ee]">
                Ir al catálogo
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').map((order) => (
                <div key={order.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
                  <div className="bg-[#111] px-6 py-4 border-b border-[#222] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Folio</p>
                      <p className="text-sm font-medium text-[#44c2cf]">#{order.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Orden Confirmada</p>
                      <p className="text-sm font-medium text-white">{new Date(String(order.placedAt)).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Total</p>
                      <p className="text-sm font-medium text-white">${(order.totalCents / 100).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Estado</p>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border mt-1 ${
                        order.status === 'ready_for_pickup' 
                          ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' 
                          : 'bg-[#222] text-gray-300 border-[#333]'
                      }`}>
                        {order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'Procesando'}
                      </span>
                    </div>
                    <div className="ml-auto">
                      <Link
                        href={`/profile/orders/${order.id}`}
                        className="inline-flex items-center text-sm font-medium text-[#44c2cf] hover:text-[#5ce1ee] transition-colors"
                      >
                        Ver Detalles
                        <ExternalLink className="w-4 h-4 ml-1" />
                      </Link>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    {order.status === 'ready_for_pickup' && (
                      <div className="mb-6 bg-[#44c2cf]/10 border border-[#44c2cf]/30 p-4 rounded-lg flex items-start">
                        <MapPin className="w-5 h-5 text-[#44c2cf] mt-0.5 mr-3 flex-shrink-0" />
                        <div>
                          <h4 className="text-sm font-bold text-[#44c2cf]">Tu pedido está listo</h4>
                          <p className="text-sm text-gray-400 mt-1">
                            Puedes pasar a recogerlo en nuestra sucursal. Da clic en "Ver Detalles" para mostrar tu código de entrega.
                          </p>
                        </div>
                      </div>
                    )}
                    <ul className="divide-y divide-[#222]">
                      {order.orderItems?.map((item: any) => (
                        <li key={item.id} className="py-4 flex">
                          <div className="ml-4 flex-1">
                            <div className="flex justify-between">
                              <h5 className="text-sm font-medium text-white">{item.productName}</h5>
                              <p className="text-sm text-white">${(item.totalCents / 100).toFixed(2)}</p>
                            </div>
                            <p className="text-sm text-gray-400 mt-1">Talla: {item.sizeUs} | Color: {item.colorName || 'Default'}</p>
                            <p className="text-sm text-gray-500 mt-1">Cantidad: {item.quantity}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-bold text-white mb-6 border-b border-[#222] pb-2 flex items-center">
            <Package className="w-5 h-5 mr-2 text-gray-400" />
            Historial de Compras
          </h2>

          {orders.filter(o => o.status === 'delivered' || o.status === 'cancelled').length === 0 ? (
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8 text-center">
              <p className="text-gray-400 mb-4">No tienes pedidos entregados o cancelados.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.filter(o => o.status === 'delivered' || o.status === 'cancelled').map((order) => (
                <div key={order.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden opacity-80 hover:opacity-100 transition-opacity">
                  <div className="bg-[#111] px-6 py-4 border-b border-[#222] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Folio</p>
                      <p className="text-sm font-medium text-gray-300">#{order.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Fecha</p>
                      <p className="text-sm font-medium text-gray-300">{new Date(String(order.placedAt)).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">Estado</p>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border mt-1 ${
                        order.status === 'delivered' 
                          ? 'bg-green-500/10 text-green-500 border-green-500/30' 
                          : 'bg-red-500/10 text-red-500 border-red-500/30'
                      }`}>
                        {order.status === 'delivered' ? 'Entregado' : 'Cancelado'}
                      </span>
                    </div>
                    <div className="ml-auto">
                      <Link
                        href={`/profile/orders/${order.id}`}
                        className="inline-flex items-center text-sm font-medium text-gray-400 hover:text-white transition-colors"
                      >
                        Ver Detalles
                        <ExternalLink className="w-4 h-4 ml-1" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
