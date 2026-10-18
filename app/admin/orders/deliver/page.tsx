import { db } from "@/src/prisma/db";
import { Package, Search, CheckCircle2, QrCode, Tag } from "lucide-react";
import { redirect } from "next/navigation";
import { markAsFulfilled } from "@/app/actions/admin";
import Link from "next/link";
import AutoRefresh from "@/components/admin/AutoRefresh";
import DeliverVerificationClient from "@/components/admin/DeliverVerificationClient";
import { Temporal } from "temporal-polyfill";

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
      } else if (order.status !== 'cancelled' && order.status !== 'delivered') {
        // Auto-link any unassigned items to available in-stock units that already have an active RFID tag
        for (const item of ((order as any).orderItems || [])) {
          const qty = item.quantity || 1;
          const assignedCount = item.orderItemUnits?.length || 0;
          const missingCount = qty - assignedCount;

          if (missingCount > 0 && item.variantId) {
            const availableUnits = await (db.orm.public.InventoryUnits as any)
              .where({ variantId: item.variantId, status: 'in_stock' })
              .include('rfidTags')
              .include('orderItemUnits')
              .all()
              .then((units: any[]) => (units || []).filter((u: any) => 
                (!u.orderItemUnits || u.orderItemUnits.length === 0) && 
                u.rfidTags?.some((t: any) => t.status === 'active')
              ));

            const toAssign = availableUnits.slice(0, missingCount);
            for (const availableUnit of toAssign) {
              try {
                await (db.orm.public.OrderItemUnits as any).create({
                  orderItemId: String(item.id),
                  unitId: String(availableUnit.id),
                  assignedAt: Temporal.Now.instant()
                });

                await (db.orm.public.InventoryUnits as any)
                  .where({ id: availableUnit.id })
                  .update({ status: 'reserved' });

                if (!item.orderItemUnits) item.orderItemUnits = [];
                item.orderItemUnits.push({
                  unitId: String(availableUnit.id),
                  orderItemId: String(item.id),
                  assignedAt: Temporal.Now.instant(),
                  unit: availableUnit
                });
              } catch (reserveErr) {
                console.warn("Could not auto-link unit on deliver page:", reserveErr);
              }
            }
          }
        }
      }
    } catch (error) {
      errorMsg = "Folio inválido.";
    }
  }

  const uiOrder = order ? {
    id: order.id,
    orderNumber: String(order.orderNumber),
    customerEmail: order.customerEmail,
    status: order.status,
    orderItems: (order.orderItems || []).map((item: any) => {
      const primaryImg = item.variant?.product?.productImages?.find((img: any) => img.isPrimary) || item.variant?.product?.productImages?.[0];
      const imgPath = item.imagePath || primaryImg?.storagePath;
      const imageUrl = imgPath
        ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
        : "/images/shoe-placeholder.png";

      const assignedUnits = (item.orderItemUnits || [])
        .map((u: any) => {
          const unit = u.unit;
          const activeTag = unit?.rfidTags?.find((t: any) => t.status === 'active') || unit?.rfidTags?.[0];
          return unit && activeTag ? {
            id: unit.id,
            serialNumber: unit.serialNumber,
            tagEpc: activeTag.epc
          } : null;
        })
        .filter(Boolean);

      return {
        id: item.id,
        productName: item.productName,
        sizeUs: String(item.sizeUs || 'N/A'),
        colorName: item.colorName || '',
        quantity: item.quantity || 1,
        imageUrl,
        assignedUnits,
        assignedUnit: assignedUnits[0] || null
      };
    })
  } : null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <AutoRefresh intervalMs={10000} />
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
          {errorMsg}
        </div>
      )}

      {uiOrder && (
        <DeliverVerificationClient order={uiOrder} />
      )}
    </div>
  );
}
