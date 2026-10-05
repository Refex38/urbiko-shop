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

    // 2. Manage Images
    const oldImages = await db.orm.public.ProductImages.where({ productId }).all();
    for (const img of oldImages) {
      await db.orm.public.ProductImages.where({ id: img.id }).delete();
    }
    
    // Ensure max 5 images
    const imagesToSave = (data.images || []).slice(0, 5);
    for (let i = 0; i < imagesToSave.length; i++) {
      const img = imagesToSave[i];
      await db.orm.public.ProductImages.create({
        productId,
        storagePath: img.url,
        isPrimary: img.isPrimary,
        sortOrder: i
      });
    }

    // 3. Manage Variants
    const existingVariants = await db.orm.public.ProductVariants.where({ productId }).all();
    const currentVariantIds = existingVariants.map(v => v.id);
    
    const incomingVariantIds = (data.variants || []).filter((v: any) => v.id).map((v: any) => v.id);
    const variantsToDelete = currentVariantIds.filter(id => !incomingVariantIds.includes(id));

    // Delete removed variants
    for (const id of variantsToDelete) {
      await db.orm.public.ProductVariants.where({ id }).delete();
    }

    // Update or Create variants
    for (const v of data.variants || []) {
      const priceCents = v.price ? Math.round(parseFloat(v.price) * 100) : null;
      if (v.id) {
        await db.orm.public.ProductVariants.where({ id: v.id }).update({
          sku: v.sku,
          sizeUs: String(v.sizeUs) as any,
          colorName: v.colorName,
          priceCents
        });
      } else {
        const newVariant = await db.orm.public.ProductVariants.create({
          productId,
          sku: v.sku,
          sizeUs: String(v.sizeUs) as any,
          colorName: v.colorName,
          priceCents
        });

        // Initialize inventory for new variant at ALM-01 if it exists
        const mainLocation = await db.orm.public.Locations.where({ code: 'ALM-01' }).first();
        if (mainLocation) {
          await db.orm.public.InventoryLevels.create({
            variantId: newVariant.id,
            locationId: mainLocation.id,
            onHand: 0,
            reserved: 0
          });
        }
      }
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
