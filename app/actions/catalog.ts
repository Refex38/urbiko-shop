"use server";

import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

// ==========================================
// CATEGORIES
// ==========================================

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

// ==========================================
// BRANDS
// ==========================================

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
