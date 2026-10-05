import { db } from "@/src/prisma/db";
import { notFound } from "next/navigation";
import ProductFormClient from "@/components/admin/ProductFormClient";

export const dynamic = 'force-dynamic';

export default async function AdminProductPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  const isNew = id === 'new';

  let product = null;
  let productImages: any[] = [];
  let variants: any[] = [];
  
  if (!isNew) {
    product = await db.orm.public.Products.where({ id }).first();
    if (!product) notFound();
    
    productImages = await db.orm.public.ProductImages.where({ productId: product.id }).orderBy(i => i.sortOrder.asc()).all();
    variants = await db.orm.public.ProductVariants.where({ productId: product.id }).all();
  }

  // We need categories and brands for the select dropdowns
  const categories = await db.orm.public.Categories.where({ isActive: true }).all();
  const brands = await db.orm.public.Brands.where({ isActive: true }).all();

  const uiCategories = categories.map(c => ({ id: c.id, name: c.name }));
  const uiBrands = brands.map(b => ({ id: b.id, name: b.name }));

  const uiProduct = product ? {
    id: product.id,
    name: product.name,
    slug: product.slug,
    styleCode: product.styleCode || "",
    description: product.description || "",
    basePriceCents: product.basePriceCents,
    categoryId: product.categoryId,
    brandId: product.brandId,
    status: product.status,
    isFeatured: product.isFeatured || false,
  } : null;

  const uiImages = productImages.map(img => ({
    id: img.id,
    storagePath: img.storagePath,
    isPrimary: img.isPrimary,
    sortOrder: img.sortOrder
  }));

  const uiVariants = variants.map(v => ({
    id: v.id,
    sku: v.sku,
    colorName: v.colorName,
    sizeUs: String(v.sizeUs),
    priceCents: v.priceCents
  }));

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-heading tracking-wider mb-2">
          {isNew ? 'NUEVO PRODUCTO' : 'EDITAR PRODUCTO'}
        </h1>
        <p className="text-gray-400">
          {isNew ? 'Agrega un nuevo par a tu catálogo.' : 'Modifica la información del producto y sus imágenes.'}
        </p>
      </div>

      <ProductFormClient 
        product={uiProduct} 
        images={uiImages} 
        variants={uiVariants}
        categories={uiCategories} 
        brands={uiBrands} 
      />
    </div>
  );
}
