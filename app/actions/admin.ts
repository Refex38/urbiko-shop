"use server";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/utils/supabase/admin";

export async function verifyAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  return profile?.role === 'admin';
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

    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error: any) {
    console.error("Error asignando fecha:", error);
    return { success: false, error: error.message };
  }
}

import { Temporal } from "temporal-polyfill";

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
        if (item.orderItemUnits.length === 0 && item.variantId) {
          const availableUnit = await db.orm.public.InventoryUnits
            .where({ variantId: item.variantId, status: 'in_stock' })
            .include('rfidTags')
            .first();

          if (availableUnit) {
            await db.orm.public.OrderItemUnits.create({
              orderItemId: item.id,
              unitId: availableUnit.id,
              assignedAt: Temporal.Now.instant()
            });

            await db.orm.public.InventoryUnits
              .where({ id: availableUnit.id })
              .update({ status: 'delivered' });
          }
        }
      }
    } catch (linkError) {
      console.warn("Could not auto-link order item units:", linkError);
    }

    revalidatePath('/admin/orders');
    revalidatePath('/admin/rfid');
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

    revalidatePath('/admin/orders');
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

    revalidatePath('/admin/orders');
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

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
