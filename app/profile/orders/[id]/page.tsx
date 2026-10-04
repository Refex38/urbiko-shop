import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Calendar, Tag, MapPin } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }
  
  const { id } = await params;

  let order = null;
  try {
    order = await db.orm.public.Orders
      .where({ id, userId: user.id })
      .include('orderItems', q => q.include('variant', v => v.include('product', p => p.include('productImages'))))
      .first();
  } catch (err) {
    console.error("Error fetching order details:", err);
  }

  if (!order) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Orden no encontrada</h2>
        <p className="text-gray-400 mb-8">El pedido que buscas no existe o no te pertenece.</p>
        <Link href="/profile" className="inline-flex items-center text-[#44c2cf] hover:text-[#5ce1ee]">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver a Mi Perfil
        </Link>
      </div>
    );
  }

  const pickupDate = (order as any).pickupDate;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <Link href="/profile" className="inline-flex items-center text-gray-400 hover:text-white transition-colors text-sm mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver a Mis Compras
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight font-heading flex items-center">
              Folio #{order.orderNumber}
            </h1>
            <p className="mt-2 text-gray-400">
              Realizado el {new Date(String(order.placedAt)).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <div>
            <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold border ${
              order.status === 'delivered' ? 'bg-green-500/10 text-green-500 border-green-500/30' :
              order.status === 'cancelled' ? 'bg-red-500/10 text-red-500 border-red-500/30' :
              order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' : 
              'bg-[#222] text-gray-300 border-[#333]'
            }`}>
              {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado / Reembolsado' : order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'Procesando'}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Sección de Recolección */}
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
          <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
            <h2 className="text-lg font-bold text-white flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-[#44c2cf]" />
              Información de Entrega (Click & Collect)
            </h2>
          </div>
          <div className="p-6">
            {order.status === 'cancelled' ? (
              <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-xl flex items-start">
                <div className="flex-1">
                  <p className="text-xl text-red-500 font-bold uppercase tracking-wider mb-2">Pedido Cancelado</p>
                  <p className="text-sm text-gray-400">
                    Lamentablemente, este pedido ha sido cancelado por la tienda. Si realizaste algún pago, el reembolso se procesará automáticamente a tu método de pago original en los próximos días hábiles.
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    Si tienes alguna duda, por favor contacta con soporte indicando tu folio <strong>#{order.orderNumber}</strong>.
                  </p>
                </div>
              </div>
            ) : order.status === 'ready_for_pickup' || order.status === 'delivered' ? (
              <div className="bg-[#44c2cf]/10 border border-[#44c2cf]/20 p-5 rounded-xl flex flex-col sm:flex-row items-start gap-6">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <Calendar className="w-6 h-6 text-[#44c2cf] mr-3 shrink-0" />
                    <p className="text-xl text-[#44c2cf] font-bold uppercase tracking-wider">
                      {order.status === 'delivered' ? 'PEDIDO ENTREGADO' : 'LISTO PARA RECOGER'}
                    </p>
                  </div>
                  
                  {order.status === 'ready_for_pickup' ? (
                    <p className="text-sm text-gray-400 mb-6">
                      Tu pedido te espera en nuestra sucursal. Por favor, presenta el siguiente código QR o el número de folio al personal de la tienda para que te entreguen tus productos:
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400 mb-6">
                      Este pedido ya fue entregado exitosamente en nuestra sucursal. ¡Gracias por tu compra!
                    </p>
                  )}
                </div>
                
                <div className="bg-white p-4 rounded-xl inline-flex flex-col items-center justify-center border-4 border-[#44c2cf] shrink-0 mx-auto sm:mx-0">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${order.orderNumber}`} 
                    alt="Código QR del Pedido"
                    className="w-32 h-32 mb-2"
                  />
                  <span className="text-black font-extrabold font-mono text-xl tracking-widest">#{order.orderNumber}</span>
                </div>
              </div>
            ) : (
              <div className="bg-[#111] border border-[#222] p-5 rounded-xl flex items-start">
                <Calendar className="w-6 h-6 text-gray-500 mr-4 shrink-0" />
                <div>
                  <p className="text-sm text-gray-400 font-bold uppercase tracking-wider mb-1">En Preparación</p>
                  <p className="text-sm text-gray-400">
                    Nuestros administradores están verificando tu pago y preparando tu pedido. En cuanto esté listo, te aparecerá aquí tu código QR para que pases a recogerlo. Revisa esta página más tarde.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sección de Productos */}
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
          <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
            <h2 className="text-lg font-bold text-white flex items-center">
              <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
              Artículos en el Pedido
            </h2>
          </div>
          <div className="p-0">
            <ul className="divide-y divide-[#222]">
              {(order as any).orderItems?.map((item: any) => {
                const imgPath = item.variant?.product?.productImages?.[0]?.storagePath || item.imagePath;
                const imageUrl = imgPath 
                  ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
                  : "/images/shoe-placeholder.png";

                return (
                  <li key={item.id} className="p-6 flex flex-col sm:flex-row justify-between sm:items-center hover:bg-[#111] transition-colors">
                    <div className="flex items-center gap-6 mb-4 sm:mb-0">
                      <img 
                        src={imageUrl}
                        alt={item.productName}
                        className="w-20 h-20 object-cover rounded bg-[#111] border border-[#222] shrink-0"
                      />
                      <div className="flex flex-col">
                        <span className="text-white font-bold text-lg mb-1">{item.productName}</span>
                        <div className="flex items-center text-sm text-gray-500 gap-4">
                          <span>Talla: <strong className="text-gray-300">{item.sizeUs}</strong></span>
                          <span>Color: <strong className="text-gray-300">{item.colorName || 'Default'}</strong></span>
                          <span>Cant: <strong className="text-gray-300">{item.quantity}</strong></span>
                        </div>
                      </div>
                    </div>
                    <div className="text-left sm:text-right sm:ml-4">
                      <span className="text-[#44c2cf] font-mono font-bold text-xl">${(item.totalCents / 100).toFixed(2)}</span>
                      <p className="text-xs text-gray-500 mt-1">Precio Unitario: ${(item.unitPriceCents / 100).toFixed(2)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="bg-[#111] px-6 py-6 border-t border-[#222]">
            <div className="flex justify-between items-center mb-2 text-gray-400">
              <span>Subtotal</span>
              <span>${(order.subtotalCents / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-4 text-gray-400 border-b border-[#222] pb-4">
              <span>Descuentos / Impuestos</span>
              <span>$0.00</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-white font-bold text-lg uppercase">Total Final</span>
              <span className="text-[#44c2cf] text-3xl font-bold font-mono">${(order.totalCents / 100).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
