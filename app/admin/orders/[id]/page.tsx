import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Calendar, MapPin, User, CheckCircle, Clock, XCircle, CreditCard, Tag } from "lucide-react";
import AssignDateForm from "@/components/admin/AssignDateForm";
import OrderPreparationClient from "@/components/admin/OrderPreparationClient";
import { Temporal } from "temporal-polyfill";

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

  const orderNumStr = String(order.orderNumber);

  // Fetch available units in stock with active tags for preparation
  const preparationItems: any[] = [];
  for (const item of (order as any).orderItems || []) {
    const primaryImg = item.variant?.product?.productImages?.find((img: any) => img.isPrimary) || item.variant?.product?.productImages?.[0];
    const imgPath = item.imagePath || primaryImg?.storagePath;
    const imageUrl = imgPath
      ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
      : "/images/shoe-placeholder.png";

    let unit = item.orderItemUnits?.[0]?.unit;
    let activeTag = unit?.rfidTags?.find((t: any) => t.status === 'active') || unit?.rfidTags?.[0];

    let availableUnits: any[] = [];
    if (item.variantId) {
      const dbUnits = await db.orm.public.InventoryUnits
        .where({ variantId: item.variantId, status: 'in_stock' })
        .include('rfidTags')
        .include('orderItemUnits')
        .all();

      availableUnits = dbUnits
        .filter((u: any) => !u.orderItemUnits || u.orderItemUnits.length === 0)
        .map((u: any) => {
          const tag = u.rfidTags?.find((t: any) => t.status === 'active');
          return {
            id: u.id,
            serialNumber: u.serialNumber,
            tagEpc: tag?.epc || null,
            hasActiveTag: Boolean(tag)
          };
        });

      // Auto-reserve if item has no unit assigned yet and an in-stock tagged unit exists
      if (!unit && (order as any).status !== 'cancelled' && (order as any).status !== 'delivered') {
        const firstTagged = availableUnits.find(u => u.hasActiveTag);
        if (firstTagged) {
          try {
            await (db.orm.public.OrderItemUnits as any).create({
              orderItemId: String(item.id),
              unitId: String(firstTagged.id),
              assignedAt: Temporal.Now.instant()
            });
            await db.orm.public.InventoryUnits.where({ id: firstTagged.id }).update({ status: 'reserved' });
            unit = {
              id: firstTagged.id,
              serialNumber: firstTagged.serialNumber,
              rfidTags: [{ epc: firstTagged.tagEpc, status: 'active' }]
            };
            activeTag = unit.rfidTags[0];
            availableUnits = availableUnits.filter(u => u.id !== firstTagged.id);
          } catch (reserveErr) {
            console.warn("Could not auto-link in order details:", reserveErr);
          }
        }
      }
    }

    preparationItems.push({
      id: item.id,
      productName: item.productName,
      sizeUs: String(item.sizeUs || 'N/A'),
      colorName: item.colorName || '',
      quantity: item.quantity,
      imageUrl,
      assignedUnit: unit && activeTag ? {
        id: unit.id,
        serialNumber: unit.serialNumber,
        tagEpc: activeTag.epc
      } : null,
      availableUnits
    });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6 sm:mb-8 border-b border-[#262626] pb-6">
        <Link href="/admin/orders" className="inline-flex items-center text-gray-400 hover:text-white transition-colors text-xs font-mono uppercase tracking-wider mb-4">
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
          Volver a Pedidos
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight uppercase flex items-center">
              Pedido #{orderNumStr}
            </h1>
            <p className="mt-1.5 text-xs font-mono text-gray-400">
              Registrado: {new Date(String(order.placedAt)).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono tracking-wider uppercase border ${
              order.paymentStatus === 'paid' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'
            }`}>
              Pago: {order.paymentStatus === 'paid' ? 'Completado' : 'Pendiente'}
            </span>
            <span className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono tracking-wider uppercase border ${
              order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
              order.status === 'cancelled' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
              order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
              'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}>
              Estado: {order.status === 'delivered' ? 'Entregado' : order.status === 'cancelled' ? 'Cancelado' : order.status === 'ready_for_pickup' ? 'Aprobado' : 'Procesando'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          <OrderPreparationClient
            orderId={order.id}
            orderNumber={orderNumStr}
            orderStatus={order.status}
            items={preparationItems}
          />

          <div className="card-urbiko rounded-sm overflow-hidden">
            <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626] flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
                <Package className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Artículos ({((order as any).orderItems || []).length})
              </h2>
              <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase">DISPATCH // INVENTORY</span>
            </div>
            <div className="p-0">
              <ul className="divide-y divide-[#262626]">
                {(order as any).orderItems?.map((item: any) => {
                  const imgPath = item.variant?.product?.productImages?.[0]?.storagePath || item.imagePath;
                  const imageUrl = imgPath
                    ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
                    : "/images/shoe-placeholder.png";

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
                          {item.orderItemUnits && item.orderItemUnits.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {item.orderItemUnits.map((u: any, idx: number) => {
                                const activeTag = u.unit?.rfidTags?.find((t: any) => t.status === 'active') || u.unit?.rfidTags?.[0];
                                if (!u.unit || !activeTag) return null;
                                return (
                                  <div key={u.unit.id || idx} className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-sm bg-[#0a0a0a] border border-[#262626] text-xs font-mono text-[#44c2cf] max-w-fit">
                                    <Tag className="w-3.5 h-3.5" />
                                    {item.quantity > 1 && <span className="text-gray-300 font-bold">Par {idx + 1}:</span>}
                                    <span>UID: {activeTag.epc}</span>
                                    <span className="text-gray-600">•</span>
                                    <span className="text-gray-400">S/N: {u.unit.serialNumber}</span>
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
          </div>

          <div className="card-urbiko rounded-sm overflow-hidden">
            <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626]">
              <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
                <CheckCircle className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Gestión de Estado
              </h2>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-mono text-gray-400 mb-4">Actualiza el estado para habilitar el QR del cliente o certificar la recolección presencial.</p>
              <div className="max-w-md">
                <AssignDateForm orderId={order.id} orderNumber={orderNumStr} status={order.status} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 sm:space-y-8">
          <div className="card-urbiko rounded-sm overflow-hidden">
            <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626]">
              <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
                <User className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Cliente
              </h2>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-white font-medium mb-1 text-sm sm:text-base">{order.customerEmail}</p>
              <p className="text-xs font-mono text-gray-500">ID: <span className="text-gray-400">{order.userId}</span></p>
            </div>
          </div>

          <div className="card-urbiko rounded-sm overflow-hidden">
            <div className="bg-[#0c0c0c] px-5 sm:px-6 py-3.5 border-b border-[#262626]">
              <h2 className="text-sm sm:text-base font-heading font-bold text-white uppercase tracking-wider flex items-center">
                <CreditCard className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Resumen de Cobro
              </h2>
            </div>
            <div className="p-5 sm:p-6">
              <div className="space-y-3 text-xs font-mono">
                <div className="flex justify-between text-gray-400">
                  <span className="uppercase">Subtotal</span>
                  <span>${(order.subtotalCents / 100).toFixed(2)}</span>
                </div>
                {((order as any).pointsRedeemed || 0) > 0 && (
                  <div className="flex justify-between text-[#44c2cf]">
                    <span className="uppercase">Descuento Puntos Urbiko ({(order as any).pointsRedeemed} pts)</span>
                    <span className="font-bold">-${(((order as any).pointsDiscountCents || 0) / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-3 mt-3 border-t border-[#262626] flex justify-between items-center">
                  <span className="text-white font-heading font-bold text-base sm:text-lg uppercase tracking-wider">Total</span>
                  <span className="text-[#44c2cf] text-2xl font-bold font-mono">${(order.totalCents / 100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {order.status === 'ready_for_pickup' && (
            <div className="card-urbiko rounded-sm overflow-hidden p-5 sm:p-6 text-center border-[#44c2cf]/40 shadow-[0_0_20px_rgba(68,194,207,0.1)]">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#44c2cf] mb-1">Código QR del Pedido</h3>
              <p className="text-[11px] font-mono text-gray-400 mb-4">El cliente debe presentar este código en sucursal.</p>
              <div className="bg-white p-3 inline-block rounded-sm border-2 border-[#44c2cf]">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${orderNumStr}`}
                  alt="QR"
                  className="w-28 h-28 sm:w-32 sm:h-32"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
