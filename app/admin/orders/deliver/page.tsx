import { db } from "@/src/prisma/db";
import { Package, Search, CheckCircle2, QrCode, Tag } from "lucide-react";
import { redirect } from "next/navigation";
import { markAsFulfilled } from "@/app/actions/admin";
import Link from "next/link";
import AutoRefresh from "@/components/admin/AutoRefresh";

export const dynamic = 'force-dynamic';

export default async function DeliverOrderPage({
  searchParams
}: {
  searchParams: Promise<{ folio?: string }>
}) {
  const { folio } = await searchParams;
  let order = null;
  let errorMsg = null;

  if (folio) {
    try {
      order = await db.orm.public.Orders
        .where({ orderNumber: BigInt(folio) })
        .include('orderItems', q => q
          .include('variant', v => v.include('product', p => p.include('productImages')))
          .include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags')))
        )
        .first();

      if (!order) {
        errorMsg = "No se encontró ningún pedido con ese folio.";
      }
    } catch (error) {
      errorMsg = "Folio inválido.";
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <AutoRefresh intervalMs={5000} />
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center">
          <QrCode className="w-8 h-8 text-[#44c2cf] mr-3" />
          <h1 className="text-3xl font-bold text-white">Escanear / Buscar Pedido</h1>
        </div>
        <Link href="/admin/orders" className="text-gray-400 hover:text-white">Volver a Pedidos</Link>
      </div>

      <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-2xl mb-8">
        <form className="flex gap-4" method="GET" action="/admin/orders/deliver">
          <input
            type="text"
            name="folio"
            defaultValue={folio || ""}
            placeholder="Ej. 100012"
            className="flex-1 bg-[#111] border border-[#222] text-white px-4 py-3 rounded-lg focus:outline-none focus:border-[#44c2cf]"
            autoFocus
          />
          <button type="submit" className="bg-[#44c2cf] text-black font-bold px-6 py-3 rounded-lg hover:bg-[#5ce1ee] flex items-center">
            <Search className="w-5 h-5 mr-2" />
            Buscar
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-500 p-4 rounded-xl mb-8">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="bg-[#111] border border-[#222] rounded-2xl overflow-hidden shadow-lg">
          <div className="p-6 border-b border-[#222] flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Folio #{order.orderNumber}</h2>
              <p className="text-gray-400 text-sm">Cliente: {order.customerEmail}</p>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${order.status === 'delivered' ? 'bg-green-500/10 text-green-500 border-green-500/30' :
                order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
                  'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
              }`}>
              {order.status === 'delivered' ? 'Entregado' : order.status === 'ready_for_pickup' ? 'Listo para Entregar' : 'Pendiente de Pago / Aprobación'}
            </span>
          </div>

          <div className="p-6">
            <h3 className="font-bold text-white mb-4 flex items-center">
              <Package className="w-5 h-5 mr-2 text-[#44c2cf]" />
              Artículos a entregar
            </h3>
            <ul className="divide-y divide-[#222] mb-6 border border-[#222] rounded-lg">
              {(order as any).orderItems?.map((item: any) => {
                const imgPath = item.variant?.product?.productImages?.[0]?.storagePath || item.imagePath;
                const imageUrl = imgPath
                  ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
                  : "/images/shoe-placeholder.png";

                return (
                  <li key={item.id} className="p-4 flex flex-col justify-between items-start bg-[#0a0a0a]">
                    <div className="flex items-center gap-4 w-full">
                      <img
                        src={imageUrl}
                        alt={item.productName}
                        className="w-16 h-16 object-cover rounded bg-[#111] border border-[#222]"
                      />
                      <div className="flex-1">
                        <span className="text-white font-medium block">{item.productName}</span>
                        <span className="text-xs text-gray-500 block">Talla: {item.sizeUs} | Color: {item.colorName || 'N/A'}</span>
                        {item.orderItemUnits?.[0]?.unit?.rfidTags?.[0] && (
                          <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-mono text-[#44c2cf] bg-[#161616] px-2 py-0.5 rounded border border-[#2a2a2a]">
                            <Tag className="w-3 h-3" />
                            UID: {item.orderItemUnits[0].unit.rfidTags[0].epc.slice(0, 16)}... • S/N: {item.orderItemUnits[0].unit.serialNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-gray-300 font-bold text-xl">x{item.quantity}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {order.status === 'ready_for_pickup' ? (
              <div className="flex flex-col gap-4">
                <form action={async () => {
                  "use server";
                  await markAsFulfilled(order.id);
                  redirect(`/admin/orders/deliver?folio=${order.orderNumber}`);
                }}>
                  <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl flex items-center justify-center text-lg transition-colors">
                    <CheckCircle2 className="w-6 h-6 mr-2" />
                    CONFIRMAR ENTREGA
                  </button>
                </form>

                <form action={async () => {
                  "use server";
                  const { cancelOrder } = await import("@/app/actions/admin");
                  await cancelOrder(order.id);
                  redirect(`/admin/orders/deliver?folio=${order.orderNumber}`);
                }}>
                  <button type="submit" className="w-full bg-transparent hover:bg-red-900/20 text-red-500 font-bold py-3 rounded-xl flex items-center justify-center transition-colors text-sm border border-red-900/30">
                    Cancelar Pedido
                  </button>
                </form>
              </div>
            ) : order.status === 'delivered' ? (
              <div className="flex flex-col gap-4">
                <div className="w-full bg-green-500/10 border border-green-500/30 text-green-500 font-bold py-4 rounded-xl flex items-center justify-center text-lg">
                  <CheckCircle2 className="w-6 h-6 mr-2" />
                  ESTE PEDIDO YA FUE ENTREGADO
                </div>
                <form action={async () => {
                  "use server";
                  const { revertDelivery } = await import("@/app/actions/admin");
                  await revertDelivery(order.id);
                  redirect(`/admin/orders/deliver?folio=${order.orderNumber}`);
                }}>
                  <button type="submit" className="w-full bg-red-900/40 hover:bg-red-800/60 text-red-500 font-bold py-3 rounded-xl flex items-center justify-center transition-colors text-sm border border-red-900/50">
                    Deshacer Entrega (Entregado por error)
                  </button>
                </form>
              </div>
            ) : order.status === 'cancelled' ? (
              <div className="w-full bg-red-500/10 border border-red-500/30 text-red-500 font-bold py-4 rounded-xl flex items-center justify-center text-lg">
                ESTE PEDIDO FUE CANCELADO
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="w-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 font-bold py-4 rounded-xl flex items-center justify-center text-lg">
                  ESTE PEDIDO AÚN NO ESTÁ APROBADO
                </div>
                <form action={async () => {
                  "use server";
                  const { cancelOrder } = await import("@/app/actions/admin");
                  await cancelOrder(order.id);
                  redirect(`/admin/orders/deliver?folio=${order.orderNumber}`);
                }}>
                  <button type="submit" className="w-full bg-transparent hover:bg-red-900/20 text-red-500 font-bold py-3 rounded-xl flex items-center justify-center transition-colors text-sm border border-red-900/30">
                    Cancelar Pedido
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
