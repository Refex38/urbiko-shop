import { notFound } from "next/navigation";
import { db } from "@/src/prisma/db";
import ProductDetailClient from "@/components/ProductDetailClient";

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const { id } = await params;

  const p = await db.orm.public.Products
    .where({ id })
    .include('category')
    .include('productImages')
    .first();

  if (!p) {
    notFound();
  }

  const variantsRaw = await db.orm.public.ProductVariants
    .where({ productId: id })
    .include('inventoryLevels')
    .all();

  const variants = variantsRaw.map((v: any) => {
    const totalOnHand = v.inventoryLevels?.reduce((acc: number, curr: any) => acc + curr.onHand, 0) || 0;
    const totalReserved = v.inventoryLevels?.reduce((acc: number, curr: any) => acc + curr.reserved, 0) || 0;
    const available = totalOnHand - totalReserved;

    return {
      id: v.id,
      sizeUs: String(v.sizeUs),
      colorName: v.colorName,
      available: Math.max(0, available),
      price: (v.priceCents ?? p.basePriceCents) / 100
    };
  }).sort((a, b) => Number(a.sizeUs) - Number(b.sizeUs));

  const images = (p.productImages || []).sort((a: any, b: any) => a.sortOrder - b.sortOrder).map((img: any) => ({
    url: img.storagePath,
    isPrimary: img.isPrimary,
    colorName: img.colorName || null
  }));

  let tradeInData: any = null;
  if (p.metaTitle === 'TRADE_IN' && p.metaDescription) {
    try {
      tradeInData = JSON.parse(p.metaDescription);
    } catch {
      tradeInData = { conditionGrade: p.metaDescription };
    }
  }

  const product = {
    id: p.id,
    name: p.name,
    price: p.basePriceCents / 100,
    compareAtPrice: p.compareAtPriceCents ? p.compareAtPriceCents / 100 : null,
    description: p.shortDescription || p.description || 'Sin descripción.',
    category: { name: p.category.name as string },
    isTradeIn: p.metaTitle === 'TRADE_IN',
    tradeInData,
    images,
    variants
  };

  return <ProductDetailClient product={product} />;
}
