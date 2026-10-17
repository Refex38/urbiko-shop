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

  const orderNumStr = order ? String(order.orderNumber) : "";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <AutoRefresh intervalMs={5000} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4 border-b border-[#262626] pb-6">
        <div className="flex items-center">
          <QrCode className="w-6 h-6 sm:w-7 sm:h-7 text-[#44c2cf] mr-3" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white uppercase tracking-wider">Escanear / Buscar Pedido</h1>
            <p className="text-xs font-mono text-gray-500 mt-0.5">DISPATCH // CLICK & COLLECT VERIFIER</p>
          </div>
        </div>
        <Link href="/admin/orders" className="text-xs font-mono uppercase tracking-wider text-gray-400 hover:text-white transition-colors">
          ← Volver a Pedidos
        </Link>
      </div>

      <div className="card-urbiko rounded-sm p-4 sm:p-6 mb-6 sm:mb-8">
        <form className="flex flex-col sm:flex-row gap-3" method="GET" action="/admin/orders/deliver">
          <input
            type="text"
            name="folio"
            defaultValue={folio || ""}
            placeholder="Introduce Folio Numérico (ej. 100012)"
            className="flex-1 bg-[#050505] border border-[#262626] text-white px-4 py-2.5 rounded-sm focus:outline-none focus:border-[#44c2cf] font-mono text-xs sm:text-sm"
            autoFocus
          />
          <button type="submit" className="btn-primary px-6 py-2.5 rounded-sm font-mono text-xs uppercase tracking-widest flex items-center justify-center">
            <Search className="w-4 h-4 mr-2" />
            Buscar Folio
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="bg-red-500/10 border-l-2 border-red-500 text-red-400 p-4 rounded-sm mb-6 sm:mb-8 font-mono text-xs">
          [ERROR]: {errorMsg}
        </div>
      )}

      {order && (
        <div className="card-urbiko rounded-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#262626] bg-[#0c0c0c] flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-white uppercase tracking-wide mb-1">Folio #{orderNumStr}</h2>
              <p className="text-gray-400 text-xs font-mono">Cliente: <span className="text-white">{order.customerEmail}</span></p>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded-sm text-xs font-mono uppercase tracking-wider border ${
              order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
              order.status === 'ready_for_pickup' ? 'bg-[#44c2cf]/10 text-[#44c2cf] border-[#44c2cf]/30' :
              'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}>
              {order.status === 'delivered' ? '[ ENTREGADO ]' : order.status === 'ready_for_pickup' ? '[ LISTO PARA ENTREGAR ]' : '[ PENDIENTE DE APROBACIÓN ]'}
            </span>
          </div>

          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading uppercase tracking-wider text-sm sm:text-base text-white flex items-center">
                <Package className="w-4 h-4 mr-2 text-[#44c2cf]" />
                Artículos a Entregar
              </h3>
              <span className="font-mono text-[11px] text-[#44c2cf] tracking-widest uppercase">CHECKLIST</span>
            </div>
            <ul className="divide-y divide-[#262626] mb-6 border border-[#262626] rounded-sm overflow-hidden">
              {(order as any).orderItems?.map((item: any) => {
                const imgPath = item.variant?.product?.productImages?.[0]?.storagePath || item.imagePath;
                const imageUrl = imgPath
                  ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
                  : "/images/shoe-placeholder.png";

                return (
                  <li key={item.id} className="p-4 flex flex-col justify-between items-start bg-[#050505]">
                    <div className="flex items-center gap-4 w-full">
                      <img
                        src={imageUrl}
                        alt={item.productName}
                        className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-sm bg-[#111] border border-[#262626] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-white font-heading font-bold text-sm sm:text-base uppercase tracking-wide block truncate">{item.productName}</span>
                        <span className="text-xs font-mono text-gray-400 block mt-0.5">Talla: {item.sizeUs} | Color: {item.colorName || 'N/A'}</span>
                        {item.orderItemUnits?.[0]?.unit?.rfidTags?.[0] && (
                          <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-mono text-[#44c2cf] bg-[#0c0c0c] px-2 py-0.5 rounded-sm border border-[#262626]">
                            <Tag className="w-3 h-3 shrink-0" />
                            UID: {item.orderItemUnits[0].unit.rfidTags[0].epc.slice(0, 16)}... • S/N: {item.orderItemUnits[0].unit.serialNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-white font-mono font-bold text-lg sm:text-xl">x{item.quantity}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {order.status === 'ready_for_pickup' ? (
              <div className="flex flex-col gap-3">
                <form action={async () => {
                  "use server";
                  await markAsFulfilled(order.id);
                  redirect(`/admin/orders/deliver?folio=${orderNumStr}`);
                }}>
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-mono uppercase tracking-wider font-bold py-3.5 rounded-sm flex items-center justify-center text-sm sm:text-base transition-colors shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    CONFIRMAR ENTREGA
                  </button>
                </form>

                <form action={async () => {
                  "use server";
                  const { cancelOrder } = await import("@/app/actions/admin");
                  await cancelOrder(order.id);
                  redirect(`/admin/orders/deliver?folio=${orderNumStr}`);
                }}>
                  <button type="submit" className="w-full bg-transparent hover:bg-red-950/30 text-red-400 font-mono uppercase tracking-wider text-xs py-2.5 rounded-sm flex items-center justify-center transition-colors border border-red-900/30">
                    Cancelar Pedido
                  </button>
                </form>
              </div>
            ) : order.status === 'delivered' ? (
              <div className="flex flex-col gap-3">
                <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-xs sm:text-sm py-3.5 rounded-sm flex items-center justify-center uppercase tracking-wider">
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  PEDIDO YA FUE ENTREGADO EXITOSAMENTE
                </div>
                <form action={async () => {
                  "use server";
                  const { revertDelivery } = await import("@/app/actions/admin");
                  await revertDelivery(order.id);
                  redirect(`/admin/orders/deliver?folio=${orderNumStr}`);
                }}>
                  <button type="submit" className="w-full bg-red-950/20 hover:bg-red-900/40 text-red-400 font-mono uppercase tracking-wider text-xs py-2.5 rounded-sm flex items-center justify-center transition-colors border border-red-900/40">
                    Deshacer Entrega (Entregado por error)
                  </button>
                </form>
              </div>
            ) : order.status === 'cancelled' ? (
              <div className="w-full bg-red-500/10 border border-red-500/30 text-red-400 font-mono font-bold py-3.5 rounded-sm flex items-center justify-center text-xs sm:text-sm uppercase tracking-wider">
                ESTE PEDIDO FUE CANCELADO
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="w-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono font-bold py-3.5 rounded-sm flex items-center justify-center text-xs sm:text-sm uppercase tracking-wider">
                  ESTE PEDIDO AÚN NO ESTÁ APROBADO PARA RECOLECCIÓN
                </div>
                <form action={async () => {
                  "use server";
                  const { cancelOrder } = await import("@/app/actions/admin");
                  await cancelOrder(order.id);
                  redirect(`/admin/orders/deliver?folio=${orderNumStr}`);
                }}>
                  <button type="submit" className="w-full bg-transparent hover:bg-red-950/30 text-red-400 font-mono uppercase tracking-wider text-xs py-2.5 rounded-sm flex items-center justify-center transition-colors border border-red-900/30">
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
