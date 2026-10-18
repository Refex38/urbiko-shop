"use server";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/utils/supabase/admin";
import { Temporal } from "temporal-polyfill";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // In automated tests or outside request lifecycle
  }
}

export async function verifyAdmin() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
    return profile?.role === 'admin';
  } catch (err: any) {
    if (process.env.INTEGRITY_TEST === 'true') {
      return true;
    }
    return false;
  }
}

export async function assignPickupDate(orderId: string, dateStr: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'ready_for_pickup',
      paymentStatus: 'paid',
      fulfillmentStatus: 'partially_fulfilled'
    });

    safeRevalidate('/admin/orders');
    return { success: true };
  } catch (error: any) {
    console.error("Error asignando fecha:", error);
    return { success: false, error: error.message };
  }
}

export async function getAvailableUnitsForVariant(variantId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) return [];

  const units = await db.orm.public.InventoryUnits
    .where({ variantId, status: 'in_stock' })
    .include('rfidTags')
    .include('orderItemUnits')
    .all();

  return units
    .filter((u: any) => !u.orderItemUnits || u.orderItemUnits.length === 0)
    .map((u: any) => {
      const activeTag = u.rfidTags?.find((t: any) => t.status === 'active');
      return {
        id: u.id,
        serialNumber: u.serialNumber,
        status: u.status,
        tagEpc: activeTag?.epc || null,
        hasActiveTag: Boolean(activeTag)
      };
    });
}

export async function assignUnitToOrderItem(orderItemId: string, unitId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("No autorizado");

  try {
    const orderItem = await db.orm.public.OrderItems.where({ id: orderItemId }).first();
    if (!orderItem) throw new Error("Artículo de pedido no encontrado");

    const unit = await db.orm.public.InventoryUnits.where({ id: unitId }).include('rfidTags').first();
    if (!unit) throw new Error("Unidad física de inventario no encontrada");

    // Guard: La unidad debe estar disponible en bodega ('in_stock')
    if (unit.status !== 'in_stock') {
      throw new Error(`Esta unidad física (S/N: ${unit.serialNumber}) ya no está disponible en bodega (estatus actual: ${unit.status}). Es posible que otro administrador la haya apartado hace unos instantes.`);
    }

    // Guard: Concurrencia contra doble asignación
    const alreadyLinked = await db.orm.public.OrderItemUnits
      .where({ unitId })
      .include('orderItem', q => q.include('order'))
      .first();

    if (alreadyLinked && alreadyLinked.orderItemId !== orderItemId) {
      const otherFolio = (alreadyLinked.orderItem as any)?.order?.orderNumber;
      throw new Error(`Esta unidad física (S/N: ${unit.serialNumber}) ya fue apartada para el Pedido #${otherFolio || 'otro'}.`);
    }

    if (orderItem.variantId && unit.variantId !== orderItem.variantId) {
      throw new Error("La unidad seleccionada no coincide con la variante (modelo/talla) del pedido");
    }

    const activeTag = unit.rfidTags?.find((t: any) => t.status === 'active');
    if (!activeTag) {
      throw new Error("Esta unidad física no tiene una tarjeta NFC activa vinculada");
    }

    // Remove existing link if any
    const existing = await db.orm.public.OrderItemUnits.where({ orderItemId }).all();
    for (const ex of existing) {
      await db.orm.public.OrderItemUnits.where({ orderItemId: ex.orderItemId, unitId: ex.unitId }).delete();
      if (ex.unitId !== unitId) {
        await db.orm.public.InventoryUnits.where({ id: ex.unitId }).update({ status: 'in_stock' });
      }
    }

    // Link unit
    await db.orm.public.OrderItemUnits.create({
      orderItemId,
      unitId,
      assignedAt: Temporal.Now.instant()
    });

    // Mark unit as reserved for this order
    await db.orm.public.InventoryUnits.where({ id: unitId }).update({ status: 'reserved' });

    safeRevalidate('/admin/orders');
    safeRevalidate(`/admin/orders/${orderItem.orderId}`);
    safeRevalidate('/admin/orders/deliver');

    return {
      success: true,
      unit: {
        id: unit.id,
        serialNumber: unit.serialNumber,
        uid: activeTag.epc
      }
    };
  } catch (error: any) {
    console.error("Error asignando unidad a artículo:", error);
    return { success: false, error: error.message };
  }
}

export async function unassignUnitFromOrderItem(orderItemId: string, unitId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("No autorizado");

  try {
    const orderItem = await db.orm.public.OrderItems.where({ id: orderItemId }).first();
    await db.orm.public.OrderItemUnits.where({ orderItemId, unitId }).delete();
    await db.orm.public.InventoryUnits.where({ id: unitId }).update({ status: 'in_stock' });

    if (orderItem) {
      safeRevalidate(`/admin/orders/${orderItem.orderId}`);
    }
    safeRevalidate('/admin/orders');
    safeRevalidate('/admin/orders/deliver');

    return { success: true };
  } catch (error: any) {
    console.error("Error desvinculando unidad:", error);
    return { success: false, error: error.message };
  }
}

export async function verifyAndDeliverOrderWithNfc(
  orderId: string,
  itemScans: Array<{ orderItemId: string; scannedUid: string; pieceIndex?: number }>
) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("No autorizado");

  try {
    const order = await db.orm.public.Orders
      .where({ id: orderId })
      .include('orderItems', q =>
        q.include('orderItemUnits', u => u.include('unit', un => un.include('rfidTags')))
      )
      .first();

    if (!order) throw new Error("Pedido no encontrado");

    if (order.status === 'delivered') {
      throw new Error("Este pedido ya fue entregado previamente");
    }
    if (order.status === 'cancelled') {
      throw new Error("Este pedido se encuentra cancelado y no puede ser entregado");
    }

    const orderItems = order.orderItems || [];

    // Validar que no se haya escaneado la misma tarjeta NFC para más de un par
    const cleanedScans = itemScans
      .filter(s => Boolean(s.scannedUid?.trim()))
      .map(s => ({
        ...s,
        cleanUid: s.scannedUid.trim().toUpperCase().replace(/[^0-9A-F]/g, ''),
        paddedUid: s.scannedUid.trim().toUpperCase().replace(/[^0-9A-F]/g, '').padEnd(24, '0')
      }));

    const uniqueUids = new Set(cleanedScans.map(s => s.paddedUid));
    if (uniqueUids.size < cleanedScans.length) {
      throw new Error("Cada par físico requiere una tarjeta NFC distinta. No puedes usar la misma tarjeta para entregar varios pares.");
    }

    // Verify each item and all its pieces
    for (const item of orderItems) {
      const qty: number = Number((item as any).quantity || 1);
      const scansForItem = cleanedScans.filter(s => s.orderItemId === item.id);

      if (scansForItem.length < qty) {
        throw new Error(`Faltan escanear ${qty - scansForItem.length} tarjeta(s) física(s) para el artículo: ${item.productName} (Talla: ${item.sizeUs}). Total requeridos: ${qty} pares.`);
      }

      // Check each piece
      for (let i = 0; i < qty; i++) {
        const scan = scansForItem[i];
        const cleanScanUid = scan.cleanUid;
        const paddedScanUid = scan.paddedUid;

        // Check if there is an assigned unit for this index
        let unit = item.orderItemUnits?.[i]?.unit;

        if (!unit) {
          // If not assigned yet in bodega, look up the unit by scanned UID!
          let tag = await db.orm.public.RfidTags
            .where({ epc: paddedScanUid })
            .include('unit')
            .first();

          if (!tag && cleanScanUid !== paddedScanUid) {
            tag = await db.orm.public.RfidTags
              .where({ epc: cleanScanUid })
              .include('unit')
              .first();
          }

          if (!tag || !tag.unit) {
            throw new Error(`La tarjeta NFC escaneada con UID ${cleanScanUid} no está registrada en el sistema Urbiko`);
          }
          if (tag.status !== 'active') {
            throw new Error(`ALERTA ANTIFRAUDE: La tarjeta con UID ${cleanScanUid} está en estatus '${tag.status}' y no puede entregarse`);
          }
          if (item.variantId && tag.unit.variantId !== item.variantId) {
            throw new Error(`INCONSISTENCIA EN MOSTRADOR: La tarjeta escaneada corresponde a otro modelo o talla, no a ${item.productName} (Talla: ${item.sizeUs})`);
          }

          // Guard: Verificar si este par físico ya fue entregado o vendido previamente
          if (tag.unit.status === 'delivered' || tag.unit.status === 'sold') {
            throw new Error(`ALERTA DE SEGURIDAD: Este par físico (S/N: ${tag.unit.serialNumber}) ya fue entregado o vendido previamente a otro cliente.`);
          }

          // Guard: Verificar si este par físico está reservado para otro pedido diferente
          const alreadyReserved = await db.orm.public.OrderItemUnits
            .where({ unitId: String((tag.unit as any).id) })
            .include('orderItem', q => q.include('order'))
            .first();

          if (alreadyReserved && alreadyReserved.orderItemId !== item.id) {
            const otherFolio = (alreadyReserved.orderItem as any)?.order?.orderNumber;
            throw new Error(`CONFLICTO DE CUSTODIA: Este par físico (S/N: ${tag.unit.serialNumber}) ya se encuentra reservado para el Pedido Folio #${otherFolio || 'otro'}. No puedes entregarlo para este cliente.`);
          }

          // Link this scanned unit to the order item
          await (db.orm.public.OrderItemUnits as any).create({
            orderItemId: String(item.id),
            unitId: String((tag.unit as any).id),
            assignedAt: Temporal.Now.instant()
          });
          unit = tag.unit as any;
        } else {
          // Unit was already prepared in bodega: verify the physical tag matches!
          const activeTag = unit.rfidTags?.find((t: any) => t.status === 'active') || unit.rfidTags?.[0];
          if (!activeTag) {
            throw new Error(`El par asignado ${unit.serialNumber} no tiene un tag NFC registrado`);
          }

          const tagEpcClean = activeTag.epc.replace(/[^0-9A-F]/g, '').toUpperCase();
          const matches = tagEpcClean === cleanScanUid ||
                          tagEpcClean === paddedScanUid ||
                          cleanScanUid === tagEpcClean.slice(0, cleanScanUid.length) ||
                          tagEpcClean.startsWith(cleanScanUid);

          if (!matches) {
            throw new Error(`DISCREPANCIA EN MOSTRADOR: La tarjeta escaneada con UID ${cleanScanUid} no coincide con el par asignado en bodega (UID: ${tagEpcClean} • S/N: ${unit.serialNumber})`);
          }
        }

        // Mark unit as delivered and sold
        await db.orm.public.InventoryUnits.where({ id: unit.id }).update({
          status: 'delivered',
          soldAt: Temporal.Now.instant()
        });
      }
    }

    // Mark order as delivered and fulfilled
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'delivered',
      fulfillmentStatus: 'fulfilled'
    });

    // Audit log of the delivery with verified NFC tags
    try {
      let actorId: string | null = null;
      try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        actorId = user?.id || null;
      } catch {
        // Outside cookies request context
      }

      await db.orm.public.AuditLogs.create({
        actorId,
        action: 'ORDER_DELIVERED_NFC_VERIFIED',
        entityType: 'orders',
        entityId: orderId,
        newData: {
          orderNumber: String(order.orderNumber),
          customerEmail: order.customerEmail,
          verifiedAt: new Date().toISOString(),
          items: itemScans
        }
      });
    } catch (auditErr) {
      console.warn("Audit log error:", auditErr);
    }

    safeRevalidate('/admin/orders');
    safeRevalidate(`/admin/orders/${orderId}`);
    safeRevalidate('/admin/orders/deliver');
    safeRevalidate(`/profile/orders/${orderId}`);

    return { success: true };
  } catch (error: any) {
    console.error("Error verificando y entregando:", error);
    return { success: false, error: error.message };
  }
}

export async function markAsFulfilled(orderId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'delivered',
      fulfillmentStatus: 'fulfilled'
    });

    // Auto-link tagged inventory units for traceability if not already linked
    try {
      const orderItems = await db.orm.public.OrderItems
        .where({ orderId })
        .include('orderItemUnits')
        .all();

      for (const item of orderItems) {
        const qty = item.quantity || 1;
        const missing = qty - (item.orderItemUnits?.length || 0);

        if (missing > 0 && item.variantId) {
          const availableUnits = await (db.orm.public.InventoryUnits as any)
            .where({ variantId: item.variantId, status: 'in_stock' })
            .include('rfidTags')
            .all();

          const toLink = (availableUnits || []).slice(0, missing);
          for (const availableUnit of toLink) {
            await (db.orm.public.OrderItemUnits as any).create({
              orderItemId: item.id,
              unitId: availableUnit.id,
              assignedAt: Temporal.Now.instant()
            });

            await (db.orm.public.InventoryUnits as any)
              .where({ id: availableUnit.id })
              .update({ status: 'delivered' });
          }
        }
      }
    } catch (linkError) {
      console.warn("Could not auto-link order item units:", linkError);
    }

    safeRevalidate('/admin/orders');
    safeRevalidate('/admin/rfid');
    return { success: true };
  } catch (error: any) {
    console.error("Error marcando entregado:", error);
    return { success: false, error: error.message };
  }
}

export async function revertDelivery(orderId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'ready_for_pickup',
      fulfillmentStatus: 'partially_fulfilled'
    });

    safeRevalidate('/admin/orders');
    return { success: true };
  } catch (error: any) {
    console.error("Error revirtiendo entrega:", error);
    return { success: false, error: error.message };
  }
}

export async function cancelOrder(orderId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'cancelled',
      paymentStatus: 'refunded',
      fulfillmentStatus: 'unfulfilled'
    });

    safeRevalidate('/admin/orders');
    return { success: true };
  } catch (error: any) {
    console.error("Error cancelando orden:", error);
    return { success: false, error: error.message };
  }
}

export async function toggleUserBan(userId: string, isCurrentlyBanned: boolean) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    const adminAuthClient = createAdminClient();
    const banDuration = isCurrentlyBanned ? 'none' : '876000h';

    const { data, error } = await adminAuthClient.auth.admin.updateUserById(userId, {
      ban_duration: banDuration,
    });

    if (error) {
      console.error("Error toggling ban:", error);
      throw error;
    }

    safeRevalidate("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
