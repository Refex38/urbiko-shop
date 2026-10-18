"use server";

import { db } from "@/src/prisma/db";
import { revalidatePath } from "next/cache";

export async function saveProduct(data: any) {
  try {
    // Validar variantes antes de tocar la base de datos
    const variants = data.variants || [];
    const seenCombos = new Set<string>();
    const seenSkus = new Set<string>();

    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const colorClean = (v.colorName || '').trim().toLowerCase();
      const sizeClean = String(v.sizeUs || '').trim();
      const skuClean = (v.sku || '').trim().toUpperCase();

      if (!colorClean || !sizeClean) {
        return { error: `La variante #${i + 1} debe tener una talla y un color válidos.` };
      }

      if (!skuClean) {
        return { error: `La variante #${i + 1} debe tener un SKU válido.` };
      }

      const comboKey = `${colorClean}___${sizeClean}`;
      if (seenCombos.has(comboKey)) {
        return { error: `Ya existe una variante con la talla ${v.sizeUs} US y el color "${v.colorName}". Cada combinación de talla y color debe ser única.` };
      }
      seenCombos.add(comboKey);

      if (seenSkus.has(skuClean)) {
        return { error: `El SKU "${v.sku}" está repetido en más de una variante. Cada variante debe tener un SKU único.` };
      }
      seenSkus.add(skuClean);
    }

    let productId = data.id;
    const basePriceCents = Math.round(parseFloat(data.basePrice) * 100);
    const compareAtPriceCents = data.compareAtPrice && !isNaN(parseFloat(data.compareAtPrice))
      ? Math.round(parseFloat(data.compareAtPrice) * 100)
      : null;

    const isTradeIn = Boolean(data.isTradeIn);
    const metaTitle = isTradeIn ? "TRADE_IN" : null;
    const metaDescription = isTradeIn && data.tradeInData 
      ? JSON.stringify(data.tradeInData) 
      : null;

    if (productId) {
      await db.orm.public.Products.where({ id: productId }).update({
        name: data.name,
        slug: data.slug,
        styleCode: data.styleCode || null,
        description: data.description,
        basePriceCents,
        compareAtPriceCents,
        categoryId: data.categoryId,
        brandId: data.brandId,
        status: data.status,
        isFeatured: data.isFeatured || false,
        metaTitle,
        metaDescription
      });
    } else {
      const newProduct = await db.orm.public.Products.create({
        name: data.name,
        slug: data.slug,
        styleCode: data.styleCode || null,
        description: data.description,
        basePriceCents,
        compareAtPriceCents,
        categoryId: data.categoryId,
        brandId: data.brandId,
        status: data.status,
        isFeatured: data.isFeatured || false,
        metaTitle,
        metaDescription
      });
      productId = newProduct.id;
    }

    const oldImages = await db.orm.public.ProductImages.where({ productId }).all();
    for (const img of oldImages) {
      await db.orm.public.ProductImages.where({ id: img.id }).delete();
    }

    const imagesToSave = (data.images || []).slice(0, 20);
    // Ensure only one global primary image to respect product_images_one_primary unique index
    let hasPrimary = false;
    for (let i = 0; i < imagesToSave.length; i++) {
      const img = imagesToSave[i];
      const isPrimary = !hasPrimary && (img.isPrimary || i === 0);
      if (isPrimary) hasPrimary = true;

      await db.orm.public.ProductImages.create({
        productId,
        storagePath: img.url,
        colorName: img.colorName?.trim() || null,
        isPrimary,
        sortOrder: i
      });
    }

    const existingVariants = await db.orm.public.ProductVariants.where({ productId }).all();
    const currentVariantIds = existingVariants.map(v => v.id);

    const incomingVariantIds = (data.variants || []).filter((v: any) => v.id).map((v: any) => v.id);
    const variantsToDelete = currentVariantIds.filter(id => !incomingVariantIds.includes(id));

    for (const id of variantsToDelete) {
      await db.orm.public.ProductVariants.where({ id }).delete();
    }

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

    try {
      revalidatePath("/admin/catalog");
      revalidatePath("/catalog");
      revalidatePath(`/products/${data.slug}`);
    } catch {
      // Ignore static generation store missing in test/CLI contexts
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error saving product:", error);
    return { error: error.message || "Error al guardar el producto" };
  }
}
