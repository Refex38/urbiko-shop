import { db } from "@/src/prisma/db";
import ActiveTagsList from "@/components/admin/ActiveTagsList";
import RfidTabsSection from "@/components/admin/RfidTabsSection";
import { Tag, ShieldAlert, Cpu, AlertOctagon } from "lucide-react";

export const dynamic = 'force-dynamic';

function toIsoString(val: any): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if ('epochMilliseconds' in val) {
      return new Date(Number(val.epochMilliseconds)).toISOString();
    }
    if (typeof val.toISOString === 'function') {
      try {
        return val.toISOString();
      } catch { }
    }
    if (typeof val.toString === 'function') {
      const str = val.toString();
      if (str && str !== '[object Object]') return str;
    }
  }
  if (typeof val === 'number') {
    return new Date(val).toISOString();
  }
  return String(val);
}

export default async function AdminRfidPage() {
  const rawVariants = await db.orm.public.ProductVariants
    .include('product', p => p.include('productImages'))
    .orderBy(v => v.createdAt.desc())
    .all();

  const variants = rawVariants.map((v: any) => {
    const primaryImg = v.product?.productImages?.find((img: any) => img.isPrimary) || v.product?.productImages?.[0];
    const imgPath = primaryImg?.storagePath;
    const imageUrl = imgPath
      ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
      : "/images/shoe-placeholder.png";

    return {
      id: v.id,
      colorName: v.colorName,
      sizeUs: String(v.sizeUs),
      imageUrl,
      product: { name: v.product?.name }
    };
  });

  // Query pending orders needing RFID tags for physical dispatch
  const rawOrders = await db.orm.public.Orders
    .include('orderItems', q => q
      .include('variant', v => v.include('product', p => p.include('productImages')))
      .include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags')))
    )
    .orderBy(o => o.createdAt.desc())
    .all();

  const pendingOrderItems: any[] = [];
  for (const order of rawOrders) {
    if (order.status === 'cancelled' || order.status === 'delivered') continue;
    for (const item of (order.orderItems || [])) {
      const qty: number = Number((item as any).quantity || 1);
      const assignedUnits = ((item as any).orderItemUnits || [])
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

      const assignedCount = assignedUnits.length;
      const missingCount = Math.max(0, qty - assignedCount);

      if (missingCount > 0 && item.variantId) {
        const primaryImg = (item as any).variant?.product?.productImages?.find((img: any) => img.isPrimary) || (item as any).variant?.product?.productImages?.[0];
        const rawImgPath = (item as any).imagePath || primaryImg?.storagePath;
        const imgPath = typeof rawImgPath === 'string' ? rawImgPath : null;
        const imageUrl = imgPath
          ? (imgPath.startsWith('/') ? imgPath : `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${imgPath}`)
          : "/images/shoe-placeholder.png";

        pendingOrderItems.push({
          orderItemId: item.id,
          orderId: order.id,
          orderFolio: String(order.orderNumber),
          orderStatus: order.status,
          customerEmail: order.customerEmail,
          variantId: item.variantId,
          productName: item.productName || item.variant?.product?.name || "Sneaker Urbiko",
          sizeUs: String(item.sizeUs || item.variant?.sizeUs || "N/A"),
          colorName: item.colorName || item.variant?.colorName || "Original",
          quantity: qty,
          assignedCount,
          missingCount,
          imageUrl,
          assignedUnits
        });
      }
    }
  }

  const rawTags = await db.orm.public.RfidTags
    .include('unit', q => q
      .include('variant', v => v.include('product'))
      .include('orderItemUnits', u => u.include('orderItem', oi => oi.include('order')))
    )
    .all();

  // Fetch audit logs for traceability
  let auditLogs: any[] = [];
  try {
    auditLogs = await db.orm.public.AuditLogs
      .where({ entityType: 'rfid_tags' })
      .include('actor')
      .all();
  } catch (err) {
    console.warn("No se pudieron cargar logs de auditoría RFID:", err);
  }

  // Map audit logs by tag id and epc
  const auditMap = new Map();
  auditLogs.forEach((log: any) => {
    if (log.entityId) auditMap.set(log.entityId, log);
    if (log.newData && typeof log.newData === 'object' && (log.newData as any).epc) {
      auditMap.set((log.newData as any).epc, log);
    }
  });

  const tags = rawTags.map((t: any) => {
    const auditLog = auditMap.get(t.id) || auditMap.get(t.epc);
    const adminName = auditLog?.actor
      ? `${auditLog.actor.firstName || ''} ${auditLog.actor.lastName || ''}`.trim() || auditLog.actor.email
      : (auditLog?.newData as any)?.adminName || "Administrador del Sistema";
    const assignedDate = t.assignedAt || auditLog?.createdAt || t.createdAt;

    const latestOrderItemUnit = t.unit?.orderItemUnits?.[0];
    const associatedOrder = latestOrderItemUnit?.orderItem?.order ? {
      orderNumber: String(latestOrderItemUnit.orderItem.order.orderNumber),
      status: latestOrderItemUnit.orderItem.order.status,
      purchaseDate: toIsoString(latestOrderItemUnit.orderItem.order.createdAt)
    } : null;

    return {
      id: t.id,
      epc: t.epc,
      status: t.status,
      assignedAt: toIsoString(assignedDate),
      deactivatedAt: toIsoString(t.deactivatedAt),
      adminName: adminName,
      orderInfo: associatedOrder,
      reason: (auditLog?.newData as any)?.reason || null,
      unit: t.unit ? {
        id: t.unit.id,
        serialNumber: t.unit.serialNumber,
        variant: t.unit.variant ? {
          sizeUs: String(t.unit.variant.sizeUs),
          colorName: t.unit.variant.colorName,
          product: {
            name: t.unit.variant.product?.name
          }
        } : null
      } : null
    };
  });

  const activeTags = tags.filter(t => t.status === 'active');
  const revokedOrLostTags = tags.filter(t => t.status === 'lost' || t.status === 'deactivated' || t.status === 'damaged');

  const formatShortDate = (dateVal?: any) => {
    const iso = toIsoString(dateVal);
    if (!iso) return "N/D";
    const d = new Date(iso);
    return isNaN(d.getTime()) ? "N/D" : d.toLocaleDateString("es-MX", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      {/* Page Title & Subtitle with Technical Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 sm:pb-6 border-b border-[#262626]">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 rounded-sm bg-[#44c2cf]/10 text-[#44c2cf] border border-[#44c2cf]/20">
            <Tag className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold uppercase tracking-wider text-white">
              Control RFID / NFC
            </h1>
            <p className="text-xs font-mono text-gray-400 mt-1">
              Gestión de UIDs de hardware, auditoría criptográfica y verificación antifraude.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-[11px] font-mono px-3 py-1 rounded-sm bg-[#0a0a0a] border border-[#262626] text-gray-300">
            Protocolo: ISO/IEC 14443A (NFC HF)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 w-full max-w-full min-w-0">
        {/* Left Column (5 cols): Dynamic Operations (Register & Verify Tabs) */}
        <div className="lg:col-span-5 w-full max-w-full min-w-0">
          <RfidTabsSection
            variants={variants}
            pendingOrderItems={pendingOrderItems}
            sampleTags={tags}
          />
        </div>

        {/* Right Column (7 cols): Active Tags & Revocation Blacklist */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8 w-full max-w-full min-w-0">
          {/* Active Tags with Dropdown & Traceability */}
          <ActiveTagsList activeTags={activeTags} />

          {/* Revoked & Blacklisted Tags History */}
          {revokedOrLostTags.length > 0 && (
            <div className="card-urbiko rounded-sm border-red-500/30 overflow-hidden shadow-[0_0_20px_rgba(239,68,68,0.05)]">
              <div className="bg-[#120606] px-4 sm:px-6 py-3.5 border-b border-red-950/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-500" />
                  <h2 className="text-xs sm:text-sm font-heading font-bold text-white uppercase tracking-wider">
                    Historial de Bajas & Lista Negra ({revokedOrLostTags.length})
                  </h2>
                </div>
                <span className="text-[10px] uppercase font-mono font-bold text-red-400 tracking-wider bg-red-950/60 px-2 py-0.5 rounded-sm border border-red-500/30">
                  Antifraude
                </span>
              </div>

              <div className="p-0 max-h-[35vh] overflow-y-auto divide-y divide-[#1e1414]">
                {revokedOrLostTags.map((tag: any) => (
                  <div key={tag.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-gray-400 font-mono line-through font-medium">
                          UID: {tag.epc}
                        </span>
                        {tag.status === 'deactivated' ? (
                          <span className="px-1.5 py-0.5 text-[10px] rounded-sm bg-red-950 text-red-400 border border-red-800 font-semibold uppercase">
                            Revocada / Lista Negra
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 text-[10px] rounded-sm bg-amber-950 text-amber-400 border border-amber-800 font-semibold uppercase">
                            Baja / Reemplazada
                          </span>
                        )}
                      </div>

                      {tag.reason && (
                        <p className="text-gray-400 text-[11px]">
                          Motivo: <span className="text-gray-300 font-medium">{tag.reason}</span>
                        </p>
                      )}
                    </div>

                    <div className="text-right flex-shrink-0 text-[11px] text-gray-500">
                      <span>Baja: {formatShortDate(tag.deactivatedAt || tag.assignedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
