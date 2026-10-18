import { db } from "@/src/prisma/db";
import { notFound } from "next/navigation";
import ProductFormClient from "@/components/admin/ProductFormClient";

export const dynamic = 'force-dynamic';

export default async function AdminProductPage({ 
  params,
  searchParams 
}: { 
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ [key: string]: string | undefined }>;
}) {
  const { id } = await params;
  const sParams = searchParams ? await searchParams : {};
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

  const categories = await db.orm.public.Categories.where({ isActive: true }).all();
  const brands = await db.orm.public.Brands.where({ isActive: true }).all();

  const uiCategories = categories.map(c => ({ id: c.id, name: c.name }));
  const uiBrands = brands.map(b => ({ id: b.id, name: b.name }));

  let tradeInData: any = null;
  if (product?.metaTitle === 'TRADE_IN' && product?.metaDescription) {
    try {
      tradeInData = JSON.parse(product.metaDescription);
    } catch {
      tradeInData = { conditionGrade: product.metaDescription };
    }
  } else if (isNew && sParams.tradeIn === 'true') {
    tradeInData = {
      conditionGrade: sParams.grade || "9.5/10 - Excelente Estado",
      boxCondition: "original_box",
      includedAccessories: "Agujetas de fábrica, Pasaporte NFC Urbiko",
      verifiedEpc: sParams.epc || "",
      serialNumber: sParams.serial || ""
    };
  }

  const uiProduct = product ? {
    id: product.id,
    name: product.name,
    slug: product.slug,
    styleCode: product.styleCode || "",
    description: product.description || "",
    basePriceCents: product.basePriceCents,
    compareAtPriceCents: product.compareAtPriceCents,
    categoryId: product.categoryId,
    brandId: product.brandId,
    status: product.status,
    isFeatured: product.isFeatured || false,
    isTradeIn: product.metaTitle === 'TRADE_IN',
    tradeInData
  } : (isNew && sParams.tradeIn === 'true' ? {
    id: undefined,
    name: sParams.name ? `${sParams.name} (Trade-In)` : "",
    slug: sParams.name ? `${sParams.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tradein-${Date.now().toString().slice(-4)}` : "",
    styleCode: sParams.serial || "",
    description: `Par físico autenticado y verificado en mostrador Urbiko mediante protocolo NFC/RFID. Incluye pasaporte digital oficial.`,
    basePriceCents: 0,
    compareAtPriceCents: null,
    categoryId: categories[0]?.id || "",
    brandId: brands[0]?.id || "",
    status: "draft",
    isFeatured: false,
    isTradeIn: true,
    tradeInData
  } : null);

  const uiImages = productImages.map(img => ({
    id: img.id,
    storagePath: img.storagePath,
    colorName: img.colorName || "",
    isPrimary: img.isPrimary,
    sortOrder: img.sortOrder
  }));

  let uiVariants = variants.map(v => ({
    id: v.id,
    sku: v.sku,
    colorName: v.colorName,
    sizeUs: String(v.sizeUs),
    priceCents: v.priceCents
  }));

  if (isNew && sParams.tradeIn === 'true' && uiVariants.length === 0) {
    uiVariants = [{
      id: undefined as any,
      sku: sParams.serial ? `TRD-${sParams.serial}` : `TRD-${Date.now().toString().slice(-6)}`,
      colorName: sParams.color || "Original",
      sizeUs: sParams.size || "8.5",
      priceCents: null
    }];
  }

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
