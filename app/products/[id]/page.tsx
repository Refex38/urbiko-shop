import { notFound } from "next/navigation";
import { db } from "@/src/prisma/db";
import ProductDetailClient from "@/components/ProductDetailClient";

// Force dynamic ensures we fetch live data on every request
export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  // In Next.js 15+, params is a promise
  const { id } = await params;
  
  // Fetch product from PostgreSQL using Prisma Next
  const p = await db.orm.public.Products
    .where({ id })
    .include('category')
    .include('productImages')
    .first();

  if (!p) {
    notFound();
  }

  // Obtenemos las variantes de este producto y sus niveles de inventario reales
  const variantsRaw = await db.orm.public.ProductVariants
    .where({ productId: id })
    .include('inventoryLevels')
    .all();

  const variants = variantsRaw.map((v: any) => {
    // Sumar stock de todas las locaciones (o de la principal)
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
    isPrimary: img.isPrimary
  }));

  const product = {
    id: p.id,
    name: p.name,
    price: p.basePriceCents / 100,
    description: p.shortDescription || p.description || 'Sin descripción.',
    category: { name: p.category.name as string },
    images,
    variants
  };

  return <ProductDetailClient product={product} />;
}
