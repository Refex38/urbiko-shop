import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Calendar, MapPin, User, CheckCircle, Clock, XCircle, CreditCard, Tag } from "lucide-react";
import AssignDateForm from "@/components/admin/AssignDateForm";

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (profile?.role !== 'admin') {
    redirect('/catalog');
  }

  const { id } = await params;

  let order = null;
  try {
    order = await db.orm.public.Orders
      .where({ id })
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
        <h2 className="text-2xl font-bold text-white mb-4">Pedido no encontrado</h2>
        <p className="text-gray-400 mb-8">El pedido que buscas no existe.</p>
        <Link href="/admin/orders" className="inline-flex items-center text-[#44c2cf] hover:text-[#5ce1ee]">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver a Pedidos
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <Link href="/admin" className="inline-flex items-center text-gray-400 hover:text-white transition-colors text-sm mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al Dashboard
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight font-heading flex items-center">
              Pedido #{order.orderNumber}
            </h1>
            <p className="mt-2 text-gray-400">
              Realizado el {new Date(String(order.placedAt)).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold border ${order.paymentStatus === 'paid' ? 'bg-green-500/10 text-green-500 border-green-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'
              }`}>
              Pago: {order.paymentStatus === 'paid' ? 'Completado' : 'Pendiente'}
            </span>
            <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold border ${order.status === 'delivered' ? 'bg-green-500/10 text-green-500 border-green-500/30' :
              order.status === 'cancelled' ? 'bg-red-500/10 text-red-500 border-red-500/30' :
                order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
                  'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
              }`}>
              Estado: {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Procesando'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
            <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
              <h2 className="text-lg font-bold text-white flex items-center">
                <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Artículos ({((order as any).orderItems || []).length})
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
                          {item.orderItemUnits?.[0]?.unit?.rfidTags?.[0] && (
                            <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs font-mono text-[#44c2cf] max-w-fit">
                              <Tag className="w-3.5 h-3.5" />
                              <span>UID de Hardware: {item.orderItemUnits[0].unit.rfidTags[0].epc}</span>
                              <span className="text-gray-600">•</span>
                              <span className="text-gray-400">S/N: {item.orderItemUnits[0].unit.serialNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-left sm:text-right sm:ml-4">
                        <span className="text-[#44c2cf] font-mono font-bold text-xl">${(item.totalCents / 100).toFixed(2)}</span>
                        <p className="text-xs text-gray-500 mt-1">Unitario: ${(item.unitPriceCents / 100).toFixed(2)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
            <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
              <h2 className="text-lg font-bold text-white flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Gestión de Estado
              </h2>
            </div>
            <div className="p-6">
              <p className="text-gray-400 mb-4 text-sm">Cambia el estado de este pedido para notificar al cliente o marcarlo como entregado.</p>
              <div className="max-w-md">
                <AssignDateForm orderId={order.id} status={order.status} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
            <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
              <h2 className="text-lg font-bold text-white flex items-center">
                <User className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Cliente
              </h2>
            </div>
            <div className="p-6">
              <p className="text-white font-medium mb-1 text-lg">{order.customerEmail}</p>
              <p className="text-sm text-gray-400">ID: <span className="font-mono text-xs">{order.userId}</span></p>
            </div>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden shadow-[0_0_15px_rgba(68,194,207,0.05)]">
            <div className="bg-[#111] px-6 py-4 border-b border-[#222]">
              <h2 className="text-lg font-bold text-white flex items-center">
                <CreditCard className="w-5 h-5 mr-2 text-[#44c2cf]" />
                Resumen de Cobro
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span>${(order.subtotalCents / 100).toFixed(2)}</span>
                </div>
                <div className="pt-4 mt-4 border-t border-[#222] flex justify-between items-center">
                  <span className="text-white font-bold text-lg">Total</span>
                  <span className="text-[#44c2cf] text-2xl font-bold font-mono">${(order.totalCents / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {order.status === 'ready_for_pickup' && (
            <div className="bg-[#44c2cf]/10 border border-[#44c2cf]/30 rounded-2xl overflow-hidden p-6 text-center">
              <h3 className="text-[#44c2cf] font-bold mb-2">Código QR del Pedido</h3>
              <p className="text-xs text-gray-400 mb-4">El cliente debe presentar este código para recolectar.</p>
              <div className="bg-white p-4 inline-block rounded-xl">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${order.orderNumber}`}
                  alt="QR"
                  className="w-32 h-32"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
