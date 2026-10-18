import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Package, MapPin, ExternalLink, Coins, Sparkles, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { getUserPointsSummary } from "@/app/actions/points";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  const { balance: pointsBalance, history: pointsHistory } = await getUserPointsSummary();

  const orders = await db.orm.public.Orders
    .where({ userId: user.id })
    .include('orderItems', q => q.include('variant', v => v.include('product')))
    .all();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white font-heading tracking-wider uppercase">
            Mi Perfil
          </h1>
          <p className="mt-1 text-gray-400 text-xs sm:text-sm font-mono">
            {profile?.firstName ? `${profile.firstName} (${user.email})` : user.email}
          </p>
        </div>
        <Link
          href="/profile/settings"
          className="inline-flex items-center justify-center bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#44c2cf] text-white px-4 py-2.5 rounded-sm text-xs font-mono uppercase tracking-wider transition-colors"
        >
          Ajustes de Perfil
        </Link>
      </div>

      <div className="space-y-12">
        {/* Mis Puntos Urbiko Card */}
        <section className="card-urbiko rounded-sm p-6 sm:p-8 relative overflow-hidden border border-[#262626]">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#44c2cf]/10 via-transparent to-transparent pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10 pb-6 border-b border-[#222]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Coins className="w-5 h-5 text-[#44c2cf]" />
                <h2 className="text-base sm:text-lg font-bold text-white font-heading uppercase tracking-wider">
                  Mis Puntos Urbiko
                </h2>
              </div>
              <p className="text-xs font-mono text-gray-400 max-w-xl">
                Canjea tus puntos en el carrito de compra para obtener descuentos directos en pares de tenis (1 pt = $1.00 MXN). Gana más puntos con el programa de Trade-In en tienda.
              </p>
            </div>

            <div className="bg-[#0c0c0c] px-6 py-4 rounded-sm border border-[#262626] font-mono text-right shrink-0">
              <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Saldo Disponible</span>
              <p className="text-3xl font-black text-[#44c2cf] mt-0.5">
                {pointsBalance.toLocaleString()} <span className="text-sm font-bold text-gray-300">PTS</span>
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Equivalente a <strong className="text-white">${pointsBalance.toFixed(2)} MXN</strong>
              </p>
            </div>
          </div>

          {/* Points History Snippet */}
          <div className="mt-6">
            <h3 className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#44c2cf]" />
              Movimientos Recientes de Puntos
            </h3>

            {pointsHistory.length === 0 ? (
              <p className="text-xs font-mono text-gray-500 py-3">
                No tienes movimientos de puntos registrados aún. Tus puntos aparecerán aquí cuando el personal de tienda te asigne bonificaciones de Trade-In o canjees puntos en compras.
              </p>
            ) : (
              <div className="space-y-2">
                {pointsHistory.slice(0, 5).map((h: any) => {
                  const isPositive = h.amount > 0;
                  return (
                    <div 
                      key={h.id} 
                      className="p-3 bg-[#0c0c0c] border border-[#222] rounded-sm flex items-center justify-between gap-4 font-mono text-xs"
                    >
                      <div className="truncate">
                        <p className="text-white font-medium truncate">{h.reason}</p>
                        <p className="text-[10px] text-gray-500 mt-0.5">
                          {new Date(h.createdAt).toLocaleDateString("es-MX", { day: 'numeric', month: 'short', year: 'numeric' })}
                          {h.orderNumber ? ` • Pedido #${h.orderNumber}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`inline-flex items-center gap-1 font-bold ${
                          isPositive ? "text-emerald-400" : "text-[#44c2cf]"
                        }`}>
                          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {isPositive ? `+${h.amount}` : h.amount} pts
                        </span>
                        <p className="text-[10px] text-gray-500">Saldo: {h.balanceAfter} pts</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold text-white mb-6 border-b border-[#262626] pb-3 flex items-center font-heading uppercase tracking-wider">
            <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
            Mis Compras Activas (Click & Collect)
          </h2>

          {orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length === 0 ? (
            <div className="card-urbiko rounded-sm p-10 text-center">
              <p className="text-gray-400 text-xs font-mono uppercase tracking-wider mb-4">No tienes compras activas en este momento.</p>
              <Link href="/catalog" className="btn-primary inline-flex text-xs font-heading uppercase tracking-wider px-6 py-3">
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').map((order) => (
                <div key={order.id} className="card-urbiko rounded-sm overflow-hidden">
                  <div className="bg-[#0a0a0a] px-5 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Folio</p>
                      <p className="text-sm font-bold text-[#44c2cf]">#{String(order.orderNumber)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Orden Confirmada</p>
                      <p className="text-xs text-white">{new Date(String(order.placedAt)).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total</p>
                      <p className="text-xs font-bold text-white">${(order.totalCents / 100).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Estado</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider border mt-1 ${order.status === 'ready_for_pickup'
                          ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30'
                          : 'bg-[#181818] text-gray-300 border-[#333]'
                        }`}>
                        {order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'Procesando'}
                      </span>
                    </div>
                    <div className="ml-auto">
                      <Link
                        href={`/profile/orders/${order.id}`}
                        className="inline-flex items-center text-xs font-heading uppercase tracking-wider text-[#44c2cf] hover:underline"
                      >
                        Ver Detalles
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    {order.status === 'ready_for_pickup' && (
                      <div className="mb-6 bg-[#161616] border border-[#44c2cf]/40 p-4 rounded-sm flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-[#44c2cf] mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-[#44c2cf] font-mono uppercase tracking-wider">Tu pedido está listo</h4>
                          <p className="text-xs text-gray-400 mt-1">
                            Puedes pasar a recogerlo en nuestra sucursal. Da clic en "Ver Detalles" para mostrar tu código de entrega.
                          </p>
                        </div>
                      </div>
                    )}
                    <ul className="divide-y divide-[#262626]">
                      {order.orderItems?.map((item: any) => (
                        <li key={item.id} className="py-3 flex">
                          <div className="flex-1">
                            <div className="flex justify-between">
                              <h5 className="text-sm font-bold text-white font-heading">{item.productName}</h5>
                              <p className="text-xs font-mono font-bold text-white">${(item.totalCents / 100).toFixed(2)}</p>
                            </div>
                            <p className="text-xs text-gray-400 mt-1 font-mono">Talla: {item.sizeUs} | Color: {item.colorName || 'Default'}</p>
                            <p className="text-[11px] text-gray-500 mt-0.5 font-mono">Cantidad: {item.quantity}</p>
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
          <h2 className="text-lg font-bold text-white mb-6 border-b border-[#262626] pb-3 flex items-center font-heading uppercase tracking-wider">
            <Package className="w-5 h-5 mr-2 text-gray-400" />
            Historial de Compras
          </h2>

          {orders.filter(o => o.status === 'delivered' || o.status === 'cancelled').length === 0 ? (
            <div className="card-urbiko rounded-sm p-8 text-center">
              <p className="text-gray-400 text-xs font-mono uppercase tracking-wider">No tienes pedidos entregados o cancelados.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.filter(o => o.status === 'delivered' || o.status === 'cancelled').map((order) => (
                <div key={order.id} className="card-urbiko rounded-sm overflow-hidden opacity-85 hover:opacity-100 transition-opacity">
                  <div className="bg-[#0a0a0a] px-5 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Folio</p>
                      <p className="text-xs font-bold text-gray-300">#{String(order.orderNumber)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Fecha</p>
                      <p className="text-xs text-gray-300">{new Date(String(order.placedAt)).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Estado</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider border mt-1 ${order.status === 'delivered'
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
