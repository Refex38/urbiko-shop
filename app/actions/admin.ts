"use server";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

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

export async function markAsFulfilled(orderId: string) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.Orders as any).where({ id: orderId }).update({
      status: 'delivered',
      fulfillmentStatus: 'fulfilled'
    });
    
    revalidatePath('/admin/orders');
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
      paymentStatus: 'refunded', // asumiendo que se hace un reembolso o se cancela el pago
      fulfillmentStatus: 'unfulfilled'
    });
    
    revalidatePath('/admin/orders');
    return { success: true };
  } catch (error: any) {
    console.error("Error cancelando orden:", error);
    return { success: false, error: error.message };
  }
}

import { createAdminClient } from "@/utils/supabase/admin";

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

export async function createShippingMethod(formData: FormData) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  const name = formData.get('name') as string;
  const price = parseFloat(formData.get('price') as string);
  const priceCents = Math.round(price * 100);

  try {
    await db.orm.public.ShippingMethods.create({
      code: `ship_${Date.now()}`,
      name: name,
      priceCents: priceCents,
      isActive: true,
      isPickup: false
    });
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function toggleShippingMethodStatus(id: string, isActive: boolean) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    await (db.orm.public.ShippingMethods as any).where({ id }).update({ isActive: !isActive });
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
