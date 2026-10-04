import Link from "next/link";
import { CheckCircle, Package, Calendar, Tag } from "lucide-react";
import { db } from "@/src/prisma/db";

export const dynamic = 'force-dynamic';

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const sessionId = searchParams.session_id;
  let order = null;

  if (sessionId) {
    try {
      order = await db.orm.public.Orders.where({ checkoutSessionId: sessionId })
        .include('orderItems')
        .first();
    } catch (error) {
      console.error("Error fetching order:", error);
    }
  }

  // Ignoramos el error de TS por la nueva columna añadida manualmente
  const pickupDate = order ? (order as any).pickupDate : null;

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl w-full space-y-8 bg-[#0a0a0a] p-10 rounded-2xl border border-[#1a1a1a] text-center shadow-[0_0_20px_rgba(68,194,207,0.1)]">
        <div className="flex justify-center">
          <CheckCircle className="h-16 w-16 text-[#44c2cf]" />
        </div>
        <h2 className="mt-6 text-3xl font-extrabold text-white tracking-tight">
          ¡Pago Exitoso!
        </h2>
        
        {order ? (
          <div className="mt-8 text-left space-y-6">
            <div className="bg-[#111] border border-[#222] p-6 rounded-xl">
              <h3 className="text-xl font-bold text-white mb-4 border-b border-[#222] pb-4 flex items-center">
                <Tag className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Detalles del Pedido
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-400 uppercase tracking-wider">Folio de Seguimiento</p>
                  <p className="text-2xl font-mono text-white mt-1">#{order.orderNumber}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-400 uppercase tracking-wider">Estado Actual</p>
                  <p className="text-lg text-[#44c2cf] font-bold mt-1 capitalize">
                    {order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'Procesando / Preparando'}
                  </p>
                </div>
              </div>

              {pickupDate ? (
                <div className="mt-6 bg-[#44c2cf]/10 border border-[#44c2cf]/20 p-4 rounded-lg flex items-start">
                  <Calendar className="w-6 h-6 text-[#44c2cf] mr-3 shrink-0" />
                  <div>
                    <p className="text-sm text-[#44c2cf] font-bold uppercase tracking-wider">Fecha de Recolección Asignada</p>
                    <p className="text-lg text-white font-medium mt-1">
                      {new Date(String(pickupDate)).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Por favor, presenta tu Folio de Seguimiento (#{order.orderNumber}) al llegar a la tienda.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 bg-[#222] border border-[#333] p-4 rounded-lg flex items-start">
                  <Calendar className="w-6 h-6 text-gray-400 mr-3 shrink-0" />
                  <div>
                    <p className="text-sm text-gray-300 font-bold uppercase tracking-wider">Fecha de Recolección</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Nuestros administradores están preparando tu pedido. Pronto se te asignará una fecha de recolección (puedes revisarlo en tu Perfil).
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#111] border border-[#222] p-6 rounded-xl mt-6">
              <h3 className="text-xl font-bold text-white mb-4 border-b border-[#222] pb-4 flex items-center">
                <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Artículos Comprados
              </h3>
              <ul className="space-y-4">
                {(order as any).orderItems?.map((item: any) => (
                  <li key={item.id} className="flex justify-between items-center text-sm bg-black p-4 rounded border border-[#222]">
                    <div className="flex flex-col">
                      <span className="text-white font-medium text-base mb-1">{item.productName}</span>
                      <span className="text-gray-500">Talla: {item.sizeUs} | Color: {item.colorName} | Cant. {item.quantity}</span>
                    </div>
                    <span className="text-[#44c2cf] font-mono font-bold text-lg">${(item.totalCents / 100).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-4 border-t border-[#222] flex justify-between items-center">
                <span className="text-gray-400 font-bold uppercase">Total Pagado</span>
                <span className="text-[#44c2cf] text-2xl font-bold font-mono">${(order.totalCents / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-400">
            Tu orden ha sido confirmada y la estamos preparando.
            {sessionId && <span className="block mt-2 font-mono text-xs text-gray-500">Sesión: {sessionId}</span>}
          </p>
        )}

        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/profile"
            className="w-full sm:w-auto flex justify-center py-3 px-6 border border-[#44c2cf] rounded-sm shadow-sm text-sm font-bold text-[#44c2cf] bg-transparent hover:bg-[#44c2cf]/10 focus:outline-none transition-all uppercase"
          >
            Ver mis pedidos
          </Link>
          <Link
            href="/catalog"
            className="w-full sm:w-auto flex justify-center py-3 px-6 border border-transparent rounded-sm shadow-sm text-sm font-bold text-black bg-[#44c2cf] hover:bg-[#5ce1ee] focus:outline-none transition-all uppercase"
          >
            Seguir comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
