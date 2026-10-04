"use server";

import { db } from "@/src/prisma/db";
import { verifyAdmin } from "./admin";
import { revalidatePath } from "next/cache";

export async function assignNewRfidTag(variantId: string, epcCode: string) {
  if (!(await verifyAdmin())) throw new Error("Unauthorized");

  try {
    // 1. Obtener location (Almacén principal)
    const location = await db.orm.public.Locations.where({ code: 'ALM-01' }).first();
    if (!location) throw new Error("No location found");

    // 2. Crear una unidad física (inventory_unit)
    const serialNumber = `URB-${variantId.split('-')[0]}-${Math.floor(Math.random()*10000)}`;
    const unit = await db.orm.public.InventoryUnits.create({
      variantId,
      locationId: location.id,
      serialNumber,
      status: 'in_stock'
    });

    // 3. Crear el tag RFID enlazado a esta unidad
    await db.orm.public.RfidTags.create({
      epc: epcCode.toUpperCase(),
      protocol: 'NFC_HF',
      unitId: unit.id,
      status: 'active'
    });

    revalidatePath('/admin/rfid');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function replaceRfidTag(oldTagId: string, newEpcCode: string) {
  if (!(await verifyAdmin())) throw new Error("Unauthorized");

  try {
    const oldTag = await db.orm.public.RfidTags.where({ id: oldTagId }).first();
    if (!oldTag || !oldTag.unitId) throw new Error("Tag no válido o sin unidad asignada");

    // Desactivar tag viejo
    await db.orm.public.RfidTags.where({ id: oldTagId }).update({
      status: 'lost',
      unitId: null
    });

    // Crear/asignar nuevo tag a esa misma unidad
    await db.orm.public.RfidTags.create({
      epc: newEpcCode.toUpperCase(),
      protocol: 'NFC_HF',
      unitId: oldTag.unitId,
      status: 'active'
    });

    revalidatePath('/admin/rfid');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
