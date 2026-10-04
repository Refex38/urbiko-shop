"use server";

import { db } from "@/src/prisma/db";
import { verifyAdmin } from "./admin";
import { revalidatePath } from "next/cache";

export async function updateVariantStock(variantId: string, locationId: string, newStock: number) {
  if (!(await verifyAdmin())) throw new Error("Unauthorized");
  if (newStock < 0) throw new Error("Stock cannot be negative");

  try {
    // Si ya existe el registro, actualizar, si no, crear
    const existing = await db.orm.public.InventoryLevels.where({
      variantId: variantId,
      locationId: locationId
    }).first();

    if (existing) {
      await db.orm.public.InventoryLevels.where({
        variantId: variantId,
        locationId: locationId
      }).update({ onHand: newStock });
    } else {
      await db.orm.public.InventoryLevels.create({
        variantId,
        locationId,
        onHand: newStock,
        reserved: 0,
        reorderPoint: 0
      });
    }

    revalidatePath('/admin/inventory');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
