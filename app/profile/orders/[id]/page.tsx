import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Package, Calendar, Tag, MapPin, ShieldCheck } from "lucide-react";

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
      .include('orderItems', q => q
        .include('variant', v => v.include('product', p => p.include('productImages')))
        .include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags')))
      )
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

  const orderNumberStr = String(order.orderNumber);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <Link href="/profile" className="inline-flex items-center text-gray-400 hover:text-white transition-colors text-xs font-mono uppercase tracking-wider mb-4">
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
          Volver a Mis Compras
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#262626] pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight uppercase">
                Folio #{orderNumberStr}
              </h1>
            </div>
            <p className="mt-2 text-xs font-mono text-gray-400">
              Registrado: {new Date(String(order.placedAt)).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <div>
            <span className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono tracking-wider uppercase border ${
              order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
              order.status === 'cancelled' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
              order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
              'bg-[#121212] text-gray-400 border-[#262626]'
            }`}>
              {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Listo para Recoger' : 'Procesando'}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-6 sm:space-y-8">
        {/* Sección de Recolección */}
        <div className="card-urbiko rounded-sm overflow-hidden">
          <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626] flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
              <MapPin className="w-4 h-4 mr-2 text-[#44c2cf]" />
              Información de Entrega // Click & Collect
            </h2>
            <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase">DISPATCH</span>
          </div>
          <div className="p-5 sm:p-6">
            {order.status === 'cancelled' ? (
              <div className="bg-red-500/10 border-l-2 border-red-500 p-4 sm:p-5 rounded-sm">
                <p className="text-sm font-heading text-red-400 font-bold uppercase tracking-wider mb-2">Pedido Cancelado</p>
                <p className="text-xs font-mono text-gray-400 leading-relaxed">
                  Lamentablemente, este pedido ha sido cancelado por la tienda. Si realizaste algún pago, el reembolso se procesará automáticamente a tu método de pago original en los próximos días hábiles.
                </p>
                <p className="text-xs font-mono text-gray-400 mt-2">
                  Soporte con referencia de folio: <strong className="text-white">#{orderNumberStr}</strong>.
                </p>
              </div>
            ) : order.status === 'ready_for_pickup' || order.status === 'delivered' ? (
              <div className="bg-[#44c2cf]/5 border border-[#44c2cf]/20 p-5 rounded-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <Calendar className="w-5 h-5 text-[#44c2cf] mr-2.5 shrink-0" />
                    <p className="text-base sm:text-lg text-[#44c2cf] font-heading font-bold uppercase tracking-wider">
                      {order.status === 'delivered' ? 'PEDIDO ENTREGADO' : 'LISTO PARA RECOGER'}
                    </p>
                  </div>

                  {order.status === 'ready_for_pickup' ? (
                    <p className="text-xs font-mono text-gray-400 leading-relaxed mb-4">
                      Tu pedido se encuentra resguardado en sucursal. Presenta el token QR o el folio numérico en mostrador para validar la autenticidad y entrega de los pares:
                    </p>
                  ) : (
                    <p className="text-xs font-mono text-gray-400 leading-relaxed mb-4">
                      Este pedido ya fue validado y entregado exitosamente en nuestra sucursal oficial.
                    </p>
                  )}
                </div>

                <div className="bg-white p-3 rounded-sm inline-flex flex-col items-center justify-center border-2 border-[#44c2cf] shrink-0 mx-auto sm:mx-0 shadow-[0_0_20px_rgba(68,194,207,0.2)]">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${orderNumberStr}`}
                    alt="Código QR del Pedido"
                    className="w-28 h-28 sm:w-32 sm:h-32 mb-1.5"
                  />
                  <span className="text-black font-extrabold font-mono text-base tracking-widest">#{orderNumberStr}</span>
                </div>
              </div>
            ) : (
              <div className="bg-[#0c0c0c] border border-[#262626] p-4 sm:p-5 rounded-sm flex items-start">
                <Calendar className="w-5 h-5 text-[#44c2cf] mr-3 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-heading text-white font-bold uppercase tracking-wider mb-1">En Preparación</p>
                  <p className="text-xs font-mono text-gray-400 leading-relaxed">
                    Nuestros administradores están verificando el inventario y preparando el par con su tag NFC. Cuando esté listo se habilitará el token QR de recolección en este panel.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sección de Productos */}
        <div className="card-urbiko rounded-sm overflow-hidden">
          <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626] flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
              <Package className="w-4 h-4 mr-2 text-[#44c2cf]" />
              Artículos en el Pedido
            </h2>
            <span className="font-mono text-[11px] text-gray-500 tracking-widest uppercase">MANIFEST</span>
          </div>
          <div className="p-0">
            <ul className="divide-y divide-[#262626]">
              {(order as any).orderItems?.map((item: any) => {
                const primaryImg = item.variant?.product?.productImages?.find((img: any) => img.isPrimary) || item.variant?.product?.productImages?.[0];
                const imgPath = item.imagePath || primaryImg?.storagePath;
                const imageUrl = imgPath
                  ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
                  : "/images/shoe-placeholder.png";

                const unit = item.orderItemUnits?.[0]?.unit;
                const activeTag = unit?.rfidTags?.find((t: any) => t.status === 'active') || unit?.rfidTags?.[0];

                return (
                  <li key={item.id} className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between sm:items-center hover:bg-[#141414] transition-colors gap-4">
                    <div className="flex items-center gap-4 sm:gap-6">
                      <img
                        src={imageUrl}
                        alt={item.productName}
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-sm bg-[#050505] border border-[#262626] shrink-0"
                      />
                      <div className="flex flex-col">
                        <span className="text-white font-heading font-bold text-base sm:text-lg uppercase tracking-wide mb-1">{item.productName}</span>
                        <div className="flex flex-wrap items-center text-xs font-mono text-gray-400 gap-x-4 gap-y-1">
                          <span>Talla: <strong className="text-white">{item.sizeUs}</strong></span>
                          <span>Color: <strong className="text-white">{item.colorName || 'Default'}</strong></span>
                          <span>Cant: <strong className="text-white">{item.quantity}</strong></span>
                        </div>

                        {item.orderItemUnits && item.orderItemUnits.length > 0 && order.status !== 'cancelled' && (
                          <div className="mt-3 space-y-2">
                            {item.orderItemUnits.map((u: any, idx: number) => {
                              const activeTag = u.unit?.rfidTags?.find((t: any) => t.status === 'active') || u.unit?.rfidTags?.[0];
                              if (!activeTag) return null;

                              // Only allow viewing the digital passport if the order has been delivered
                              if (order.status === 'delivered') {
                                return (
                                  <div key={u.unit?.id || idx} className="flex flex-wrap items-center gap-2">
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#101920] border border-[#44c2cf]/40 text-xs font-mono text-[#44c2cf]">
                                      <Tag className="w-3.5 h-3.5 shrink-0" />
                                      <span>Chip NFC {item.quantity > 1 ? `(Par ${idx + 1}):` : 'Oficial:'} {activeTag.epc.slice(0, 16)}...</span>
                                    </div>
                                    <Link
                                      href={`/passport/${activeTag.epc}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#44c2cf]/10 hover:bg-[#44c2cf] text-[#44c2cf] hover:text-black border border-[#44c2cf]/40 font-mono text-xs uppercase tracking-wider font-semibold transition-colors"
                                    >
                                      <span>Ver Pasaporte {item.quantity > 1 ? `Par ${idx + 1}` : 'Digital'}</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </Link>
                                  </div>
                                );
                              }

                              // Order is active (ready_for_pickup / processing / pending): show informative locked status
                              return (
                                <div key={u.unit?.id || idx} className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-sm bg-[#0c0c0c] border border-[#262626] text-[11px] font-mono text-gray-400">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#44c2cf] shrink-0" />
                                  <span>Pasaporte Digital NFC {item.quantity > 1 ? `(Par ${idx + 1})` : ''} • Disponible una vez que el pedido sea entregado</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-[#44c2cf] font-mono font-bold text-lg sm:text-xl">${(item.totalCents / 100).toFixed(2)}</span>
                      <p className="text-[11px] font-mono text-gray-500 mt-0.5">Unit: ${(item.unitPriceCents / 100).toFixed(2)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="bg-[#0c0c0c] px-5 sm:px-6 py-4 sm:py-5 border-t border-[#262626]">
            <div className="flex justify-between items-center mb-2 text-xs font-mono text-gray-400">
              <span className="uppercase">Subtotal</span>
              <span>${(order.subtotalCents / 100).toFixed(2)}</span>
            </div>
            {((order as any).pointsRedeemed || 0) > 0 && (
              <div className="flex justify-between items-center mb-2 text-xs font-mono text-[#44c2cf]">
                <span className="uppercase">Descuento Puntos Urbiko ({(order as any).pointsRedeemed} pts)</span>
                <span className="font-bold">-${(((order as any).pointsDiscountCents || 0) / 100).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-[#1f1f1f]">
              <span className="text-white font-heading font-bold text-base sm:text-lg uppercase tracking-wider">Total</span>
              <span className="text-[#44c2cf] text-2xl sm:text-3xl font-bold font-mono">${(order.totalCents / 100).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
