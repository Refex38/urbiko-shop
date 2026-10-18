import Link from "next/link";
import { CheckCircle, Package, Calendar, Tag, ArrowRight } from "lucide-react";
import { db } from "@/src/prisma/db";

export const dynamic = 'force-dynamic';

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;
  let order = null;

  if (sessionId) {
    try {
      order = await db.orm.public.Orders.where({ checkoutSessionId: sessionId })
        .include('orderItems')
        .first();

      if (!order) {
        order = await db.orm.public.Orders.where({ id: sessionId })
          .include('orderItems')
          .first();
      }
    } catch (error) {
      console.error("Error fetching order:", error);
    }
  }

  const pickupDate = order ? (order as any).pickupDate : null;

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#050505]">
      <div className="max-w-3xl w-full space-y-6 card-urbiko p-6 sm:p-10 rounded-sm text-center">
        <div className="w-16 h-16 rounded-sm bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle className="h-8 w-8 text-emerald-400" />
        </div>

        <div className="space-y-2">
          <div className="inline-block px-3 py-1 bg-emerald-950/30 border border-emerald-800/50 text-emerald-400 font-mono text-xs uppercase tracking-wider rounded-sm">
            Transacción Confirmada
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white font-heading uppercase tracking-wider">
            ¡Pago Exitoso!
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md mx-auto">
            Hemos recibido tu orden y estamos asignando el calzado con su respectiva tarjeta inteligente NFC en almacén.
          </p>
        </div>

        {order ? (
          <div className="mt-8 text-left space-y-5">
            <div className="bg-[#0a0a0a] border border-[#262626] p-5 sm:p-6 rounded-sm space-y-4">
              <h2 className="text-sm font-bold text-white font-heading uppercase tracking-wider border-b border-[#262626] pb-3 flex items-center">
                <Tag className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Detalles del Pedido
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                <div className="bg-[#121212] p-3 rounded-sm border border-[#262626]">
                  <p className="text-gray-500 uppercase tracking-wider text-[10px]">Folio de Seguimiento</p>
                  <p className="text-base sm:text-lg font-bold text-white mt-0.5">#{String(order.orderNumber)}</p>
                </div>

                <div className="bg-[#121212] p-3 rounded-sm border border-[#262626]">
                  <p className="text-gray-500 uppercase tracking-wider text-[10px]">Estado Actual</p>
                  <p className="text-base sm:text-lg font-bold text-[#44c2cf] mt-0.5 capitalize">
                    {order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'En Preparación'}
                  </p>
                </div>
              </div>

              {pickupDate ? (
                <div className="bg-[#121212] border border-[#44c2cf]/30 p-4 rounded-sm flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-[#44c2cf] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#44c2cf] font-mono font-bold uppercase tracking-wider">Fecha de Recolección Asignada</p>
                    <p className="text-sm text-white font-bold mt-1 font-mono">
                      {new Date(String(pickupDate)).toLocaleDateString("es-MX", { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Presenta tu Folio (#{String(order.orderNumber)}) al acudir a la Smart Store.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-[#121212] border border-[#262626] p-4 rounded-sm flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-300 font-mono font-bold uppercase tracking-wider">Fecha de Recolección</p>
                    <p className="text-xs text-gray-400 mt-1">
                      El personal del almacén está inspeccionando y etiquetando tu par. Recibirás notificación cuando esté listo.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#0a0a0a] border border-[#262626] p-5 sm:p-6 rounded-sm">
              <h2 className="text-sm font-bold text-white font-heading uppercase tracking-wider mb-4 border-b border-[#262626] pb-3 flex items-center">
                <Package className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Artículos en la Orden
              </h2>
              <ul className="space-y-2.5">
                {(order as any).orderItems?.map((item: any) => (
                  <li key={item.id} className="flex justify-between items-center text-xs bg-[#121212] p-3 rounded-sm border border-[#262626]">
                    <div className="flex flex-col">
                      <span className="text-white font-bold font-heading text-sm mb-0.5">{item.productName}</span>
                      <span className="text-gray-400 font-mono text-[11px]">Talla: {item.sizeUs} | Color: {item.colorName} | Cant: {item.quantity}</span>
                    </div>
                    <span className="text-[#44c2cf] font-mono font-bold text-sm">${(item.totalCents / 100).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 pt-3 border-t border-[#262626] space-y-1.5 font-mono text-xs">
                <div className="flex justify-between items-center text-gray-400">
                  <span className="uppercase">Subtotal</span>
                  <span>${(order.subtotalCents / 100).toFixed(2)}</span>
                </div>
                {(order as any).pointsRedeemed > 0 && (
                  <div className="flex justify-between items-center text-[#44c2cf]">
                    <span className="uppercase">Descuento Puntos Urbiko ({(order as any).pointsRedeemed} pts)</span>
                    <span className="font-bold">-${(((order as any).pointsDiscountCents || 0) / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-[#1f1f1f]">
                  <span className="text-white text-xs font-bold uppercase">Total Pagado</span>
                  <span className="text-[#44c2cf] text-xl font-bold">${(order.totalCents / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-400 font-mono">
            Tu orden ha sido confirmada y la estamos preparando.
            {sessionId && <span className="block mt-2 font-mono text-[11px] text-gray-500">Sesión: {sessionId}</span>}
          </p>
        )}

        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/profile"
            className="btn-secondary w-full sm:w-auto text-xs font-heading uppercase tracking-wider py-3 px-6 text-center"
          >
            Ver mis pedidos
          </Link>
          <Link
            href="/catalog"
            className="btn-primary w-full sm:w-auto text-xs font-heading uppercase tracking-wider py-3 px-6 text-center"
          >
            Seguir comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
