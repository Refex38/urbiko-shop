"use server";

import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

export async function saveProduct(data: any) {
  try {
    let productId = data.id;
    const basePriceCents = Math.round(parseFloat(data.basePrice) * 100);

    // 1. Create or Update Product
    if (productId) {
      await db.orm.public.Products.where({ id: productId }).update({
        name: data.name,
        slug: data.slug,
        styleCode: data.styleCode || null,
        description: data.description,
        basePriceCents,
        categoryId: data.categoryId,
        brandId: data.brandId,
        status: data.status,
        isFeatured: data.isFeatured || false
      });
    } else {
      const newProduct = await db.orm.public.Products.create({
        name: data.name,
        slug: data.slug,
        styleCode: data.styleCode || null,
        description: data.description,
        basePriceCents,
        categoryId: data.categoryId,
        brandId: data.brandId,
        status: data.status,
        isFeatured: data.isFeatured || false
      });
      productId = newProduct.id;
    }

    // 2. Manage Images (delete all existing and recreate to simplify for now)
    await db.orm.public.ProductImages.where({ productId }).delete();
    
    // Create new images
    for (let i = 0; i < data.images.length; i++) {
      const img = data.images[i];
      await db.orm.public.ProductImages.create({
        productId,
        storagePath: img.url,
        isPrimary: img.isPrimary,
        sortOrder: i
      });
    }

    revalidatePath("/admin/catalog");
    revalidatePath("/catalog");
    revalidatePath(`/products/${data.slug}`);
    
    return { success: true };
  } catch (error: any) {
    console.error("Error saving product:", error);
    return { error: error.message || "Error al guardar el producto" };
  }
}
