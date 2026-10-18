"use server";

import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

export async function saveCategory(data: { id?: string; name: string; slug: string; isActive: boolean; imagePath: string }) {
  try {
    if (data.id) {
      await db.orm.public.Categories.where({ id: data.id }).update({
        name: data.name,
        slug: data.slug,
        isActive: data.isActive,
        imagePath: data.imagePath || null
      });
    } else {
      await db.orm.public.Categories.create({
        name: data.name,
        slug: data.slug,
        isActive: data.isActive,
        imagePath: data.imagePath || null
      });
    }
    revalidatePath("/admin/catalog");
    revalidatePath("/catalog");
    return { success: true };
  } catch (error: any) {
    console.error("Error saving category:", error);
    return { error: error.message || "Error al guardar la categoría" };
  }
}

export async function deleteCategory(id: string) {
  try {
    await db.orm.public.Categories.where({ id }).delete();
    revalidatePath("/admin/catalog");
    revalidatePath("/catalog");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting category:", error);
    return { error: error.message || "Error al eliminar la categoría. Asegúrate de que no tenga productos asociados." };
  }
}


export async function saveBrand(data: { id?: string; name: string; slug: string; isActive: boolean }) {
  try {
    if (data.id) {
      await db.orm.public.Brands.where({ id: data.id }).update({
        name: data.name,
        slug: data.slug,
        isActive: data.isActive
      });
    } else {
      await db.orm.public.Brands.create({
        name: data.name,
        slug: data.slug,
        isActive: data.isActive
      });
    }
    revalidatePath("/admin/catalog");
    return { success: true };
  } catch (error: any) {
    console.error("Error saving brand:", error);
    return { error: error.message || "Error al guardar la marca" };
  }
}

export async function deleteBrand(id: string) {
  try {
    await db.orm.public.Brands.where({ id }).delete();
    revalidatePath("/admin/catalog");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting brand:", error);
    return { error: error.message || "Error al eliminar la marca. Asegúrate de que no tenga productos asociados." };
  }
}

export async function deleteProduct(id: string) {
  try {
    const product = await db.orm.public.Products.where({ id }).first();
    if (!product) return { error: "Producto no encontrado." };

    const variants = await db.orm.public.ProductVariants.where({ productId: id }).all();

    // Check if any variant has existing order items
    let hasOrders = false;
    for (const v of variants) {
      const ordersCount = await db.orm.public.OrderItems.where({ variantId: v.id }).all();
      if (ordersCount.length > 0) {
        hasOrders = true;
        break;
      }
    }

    if (hasOrders) {
      // Soft-archive product to preserve historical customer orders
      await db.orm.public.Products.where({ id }).update({ status: 'archived' });
      revalidatePath("/admin/catalog");
      revalidatePath("/catalog");
      return { success: true, message: "El producto tiene órdenes asociadas. Fue archivado para preservar la integridad del historial." };
    }

    // Clean up dependent tables safely
    for (const v of variants) {
      await db.orm.public.InventoryLevels.where({ variantId: v.id }).delete();
      const units = await db.orm.public.InventoryUnits.where({ variantId: v.id }).all();
      for (const u of units) {
        await db.orm.public.RfidTags.where({ unitId: u.id }).delete();
        await db.orm.public.InventoryUnits.where({ id: u.id }).delete();
      }
      await db.orm.public.ProductVariants.where({ id: v.id }).delete();
    }
    await db.orm.public.ProductImages.where({ productId: id }).delete();
    await db.orm.public.Products.where({ id }).delete();

    revalidatePath("/admin/catalog");
    revalidatePath("/catalog");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product:", error);
    try {
      await db.orm.public.Products.where({ id }).update({ status: 'archived' });
      revalidatePath("/admin/catalog");
      revalidatePath("/catalog");
      return { success: true, message: "El producto fue archivado." };
    } catch {
      return { error: error.message || "Error al eliminar el producto." };
    }
  }
}

